import './style.css';
import { createCommandFactory, createStore } from './app/dispatch.ts';
import { DEFAULT_MAX_FRAME_MS, DEFAULT_STEP_MS, FixedStepLoop } from './app/loop.ts';
import { PauseController } from './app/pause.ts';
import { createDayStarts, rewindDay } from './app/rewind.ts';
import {
  SETTINGS_KEY,
  changeSetting,
  effectiveReducedMotion,
  loadSettings,
  parseSettings,
  saveSettings,
  type KeyValueStorage,
  type Settings,
} from './app/settings-store.ts';
import { flags } from './params/flags.ts';
import { PARAMS } from './params/params.ts';
import { applyCommand } from './sim/core.ts';
import { createInitialState } from './sim/state.ts';
import { createDesk } from './ui/desk.ts';
import { createGameOver } from './ui/gameover.ts';
import { createPauseMenu } from './ui/menu.ts';
import { createTimeNotice } from './ui/notice.ts';
import { createTitle, notesHref } from './ui/title.ts';

// Entry point: the title screen, then the 2D desk with the HUD, driven by the fixed-step loop and
// stopped by the pause rules. Later tasks add saving and continuing, and the 3D view.

function browserStorage(): KeyValueStorage | null {
  try {
    return window.localStorage;
  } catch {
    // Some in-app browsers throw on merely reading localStorage.
    return null;
  }
}

function randomWord(): string {
  return crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
}

async function boot(app: HTMLElement): Promise<void> {
  const storage = browserStorage();
  const loaded = loadSettings(storage);
  let settings: Settings = loaded.settings;
  // The stored record matches this tab's own, so a change can be applied on top of it.
  let storedIsCurrent = loaded.available;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const applySettings = () => {
    const root = document.documentElement;
    root.dataset.motion = effectiveReducedMotion(settings, motionQuery.matches) ? 'reduced' : 'full';
    root.dataset.view = settings.desk2d ? '2d' : '3d';
  };
  applySettings();
  motionQuery.addEventListener('change', applySettings);

  // The seed comes from the browser here, in the shell; the core only ever uses the seeded generator.
  let seed = crypto.getRandomValues(new Uint32Array(1))[0];
  // Development mode only: a production build drops this branch and the debug module with it (R78).
  // MODE, not DEV: DEV follows NODE_ENV, which a test runner may set while it runs a production build.
  const debug = import.meta.env.MODE === 'development' ? await import('./app/debug.ts') : null;
  if (debug !== null) seed = debug.debugSeed(window.location.search) ?? seed;

  const store = createStore(createInitialState(seed, PARAMS), PARAMS);
  if (debug !== null) debug.installDebug(window as unknown as Record<string, unknown>, store, PARAMS);
  const command = createCommandFactory(randomWord());
  const desk = createDesk(document, PARAMS, { command, dispatch: (c) => void store.dispatch(c) });
  // The state at each day's open, so an ended run can rewind to the previous business day (R40).
  const dayStarts = createDayStarts(store.state);
  const gameOver = createGameOver(document, {
    onRewind() {
      const target = dayStarts.target(store.state);
      if (target === null) return;
      dayStarts.rewound(target);
      store.replace(target);
    },
    onNewGame() {
      const name = store.state.companyName;
      let next = createInitialState(crypto.getRandomValues(new Uint32Array(1))[0], PARAMS);
      // The name was accepted once, so it is accepted again.
      if (name !== '') next = applyCommand(next, command('setCompanyName', { name }), PARAMS).state;
      dayStarts.reset(next);
      store.replace(next);
    },
  });
  const showEnd = () => {
    const end = store.state.bank.runEnd;
    gameOver.update(store.state, end !== null && dayStarts.target(store.state) !== null ? rewindDay(end.day) : null);
  };
  store.subscribe((state) => {
    dayStarts.record(state);
    showEnd();
  });
  const notes = notesHref(flags.launch);
  const notice = createTimeNotice(document, PARAMS, { notesHref: notes });

  const loop = new FixedStepLoop({
    stepMs: DEFAULT_STEP_MS,
    maxFrameMs: DEFAULT_MAX_FRAME_MS,
    onStep: (ms) => store.advance(ms),
    onFrame: () => desk.update(store.state),
    scheduler: { request: (cb) => requestAnimationFrame(cb), cancel: (h) => cancelAnimationFrame(h) },
  });
  // Game time runs only while nothing holds it: the title screen, a menu or a hidden page (R16).
  const pause = new PauseController((running) => (running ? loop.start() : loop.stop()), document.hidden ? ['title', 'hidden'] : ['title']);
  document.addEventListener('visibilitychange', () => (document.hidden ? pause.hold('hidden') : pause.release('hidden')));

  const menu = createPauseMenu(document, {
    notesHref: notes,
    onOpen: () => pause.hold('menu'),
    onClose: () => pause.release('menu'),
    settings: () => ({
      settings,
      devicePrefersReducedMotion: motionQuery.matches,
      remembered: loaded.available,
      onChange(key, value) {
        settings = changeSetting(storage, storedIsCurrent, settings, key, value);
        storedIsCurrent = saveSettings(storage, settings);
        applySettings();
      },
    }),
  });
  // Another tab changed the record: follow it, so this tab's next change does not undo theirs.
  window.addEventListener('storage', (event) => {
    if (event.key !== SETTINGS_KEY || event.storageArea !== storage || !storedIsCurrent) return;
    settings = parseSettings(event.newValue);
    applySettings();
  });

  const company = document.createElement('p');
  company.className = 'company';
  const pauseButton = document.createElement('button');
  pauseButton.type = 'button';
  pauseButton.className = 'pause';
  pauseButton.textContent = 'Pause';
  pauseButton.addEventListener('click', () => menu.show());
  const bar = document.createElement('header');
  bar.className = 'bar';
  bar.append(company, pauseButton);

  // Returns why the name was refused, and then play does not start.
  const play = (companyName: string): string | null => {
    if (companyName !== '') {
      const refused = store.dispatch(command('setCompanyName', { name: companyName })).find((e) => e.type === 'commandRejected');
      if (refused !== undefined) return `Choose another company name: the ${refused.reason}.`;
    }
    // Shown as text only, never as markup.
    company.textContent = store.state.companyName;
    desk.update(store.state);
    app.replaceChildren(bar, notice.element, gameOver.element, desk.element, menu.element);
    // The HUD shows the settlement cutoff from the first frame of play, so the one-time notice on
    // compressed time comes with it (R15). Panels that later show a window or deadline call it too.
    notice.deadlineShown();
    // Esc pauses (R5); while the menu is open the browser's own Esc closes it, and where the
    // browser has no modal dialog the menu's close does.
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      if (menu.open) menu.close();
      else menu.show();
    });
    pause.release('title');
    return null;
  };

  app.replaceChildren(
    createTitle(document, {
      canContinue: false,
      preview: !flags.launch,
      notesHref: notes,
      onStart: play,
      onContinue: () => void play(''),
    }).element,
  );
}

const app = document.getElementById('app');
if (app !== null) void boot(app);
