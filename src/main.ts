import './style.css';
import './ui/styles/touch.css';
import './ui/styles/compact.css';
import './ui/styles/sound.css';
import './ui/styles/glossary.css';
import { createAutosave } from './app/autosave.ts';
import { browserOf, errorText, markResume, ownScripts, reportText, takeResume, watchUnhandled, type SessionStore } from './app/errors.ts';
import { createCommandFactory, createStore } from './app/dispatch.ts';
import { DEFAULT_MAX_FRAME_MS, DEFAULT_STEP_MS, FixedStepLoop } from './app/loop.ts';
import { displayMode, type Fallback } from './app/mode.ts';
import { PauseController } from './app/pause.ts';
import { createRunEnd } from './app/rewind.ts';
import { SILENT_BACKEND, createSound, createWebAudioBackend } from './app/sound.ts';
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
import { newGameOptions } from './app/flags.ts';
import { PARAMS } from './params/params.ts';
import { createInitialState } from './sim/state.ts';
import { gameOf, loadGame, saveKeysFor } from './save/load.ts';
import { BUILD_ID } from './save/serialise.ts';
import { createSaver } from './save/slots.ts';
import { RETURN_CLAIM_DELAY_MS, createTabSaver } from './save/tabs.ts';
import { exportCode, importCode } from './save/code.ts';
import { firstReviewOpen } from './sim/story.ts';
import { tutorialPaused } from './sim/tutorial.ts';
import { continueText, createContinueDetail, createNewerSave, createSaveNotice, createUnreadableSave } from './ui/continue.ts';
import { createCrashScreen } from './ui/crash.ts';
import { createDesk } from './ui/desk.ts';
import { createGameOver } from './ui/gameover.ts';
import { createHirePrompt } from './ui/hiring.ts';
import { createIncidentNotice } from './ui/incident.ts';
import { createOfficePrompt } from './ui/office.ts';
import { inOffice } from './sim/staff/milestone.ts';
import { createBottomStrip, createLayout } from './ui/layout.ts';
import { createBankNotice } from './ui/hud.ts';
import { walkPromptOf } from './ui/overlay.ts';
import { createPauseMenu } from './ui/menu.ts';
import { createReport } from './ui/report.ts';
import { createSaveCodePanel, createTitleSaveCode } from './ui/save-code.ts';
import { createSaveWarning } from './ui/save-warning.ts';
import { browserDevice, recordHref, shareText } from './ui/share.ts';
import { createFeedNotice, createNoticeSlot, createSwitchNotice, createTimeNotice } from './ui/notice.ts';
import { createTitle, notesHref } from './ui/title.ts';
import { createTutorialCard } from './ui/tutorial.ts';
import { createSoundControl } from './ui/sound-control.ts';
import { isTouchDevice } from './view3d/input/touch.ts';
import { shakeFor } from './view3d/motion.ts';
import { describeQuality } from './view3d/quality.ts';
import type { SpaceId, View3d } from './view3d/scene.ts';
import type { WallLine } from './view3d/board.ts';
import { PLAY_WAIT_MS, loadView3d, type View3dModule } from './view3d/loader.ts';
import { hasWebGL2 } from './view3d/context.ts';
import { boardModel } from './ui/panels/board.ts';
import type { StaffSeat } from './view3d/staff.ts';
import type { GameState } from './sim/state.ts';

// Entry point: the title screen, then play: the 3D garage in first person with the desk's HUD and
// station panels over it, or the 2D desk alone where there is no WebGL2, the WebGL context was lost
// and not restored within 3 s, or 2D desk mode is on; the desk says why when the player did not
// choose it (R9). Either way it is the same store, so the same game. Game time comes from the
// fixed-step loop and stops with the pause rules; a tutorial prompt and the hiring screen stop it too
// (R16, R61). When hiring unlocks the game prompts the first hire, and each hire gets a desk in the
// garage (R45, R47). At the growth milestone the game offers a move to the office, where each hire
// has a desk and walking up to one shows their queue, rules and recent decisions (R56).
// The game saves itself in this browser and offers to continue it on the next visit (R65); a
// current save that cannot be read gives way to its backup, said so, and when neither can be read
// the title screen offers a new game and the unreadable data as a save code (R68). The pause menu
// gives the game as a save code and loads one, and the title screen loads one too, so a game moves
// to another browser or device; a code that fails any check changes nothing (R66, R67).
// An unhandled error in the game's own scripts stops the game and the crash recovery screen takes
// the page: it reloads from the last save or goes back to the title screen, offers the error report
// to copy, and sends nothing anywhere (R83). Errors from scripts an in-app browser or an extension
// injects are let pass (F3).
// The 3D world's code is a chunk of its own, asked for once the title screen is drawn, so the title
// screen never waits for three.js (R3); play that starts before it arrives waits on the title hold.

function browserStorage(): KeyValueStorage | null {
  try {
    return window.localStorage;
  } catch {
    // Some in-app browsers throw on merely reading localStorage.
    return null;
  }
}

function sessionStore(): SessionStore | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

function randomWord(): string {
  return crypto.getRandomValues(new Uint32Array(1))[0].toString(36);
}

async function boot(app: HTMLElement): Promise<void> {
  // The error boundary, first of all, so an error anywhere from here on stops the game (R83). What
  // it stops and the seed it reports are filled in below as they come to exist.
  let crashed = false;
  let stopPlay = () => {};
  let seedNow = (): number | null => null;
  // This page was loaded by the crash screen's reload: go straight into the last save.
  const resume = takeResume(sessionStore());
  watchUnhandled(
    window,
    (error) => {
      crashed = true;
      try {
        stopPlay();
      } catch {
        // The loop stops first; whatever else failed to stop is covered by the screen.
      }
      showCrash(app, error, seedNow(), resume);
    },
    ownScripts(window.location.href),
  );
  const storage = browserStorage();
  const loaded = loadSettings(storage);
  let settings: Settings = loaded.settings;
  // The stored record matches this tab's own, so a change can be applied on top of it.
  let storedIsCurrent = loaded.available;
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  // A touch device walks with the on-screen stick, looks by dragging and taps to open (R6).
  const touch = isTouchDevice(window);
  document.documentElement.dataset.touch = touch ? 'on' : 'off';
  const applySettings = () => {
    const root = document.documentElement;
    root.dataset.motion = effectiveReducedMotion(settings, motionQuery.matches) ? 'reduced' : 'full';
    root.dataset.view = settings.desk2d ? '2d' : '3d';
  };
  applySettings();
  motionQuery.addEventListener('change', applySettings);
  // Sound starts muted; one tap on a sound control turns it on, and the choice is kept on this
  // device (R14). The build's sound flag can leave it out altogether (R81).
  const sound = createSound({
    enabled: flags.sound,
    on: settings.sound,
    backend: () => createWebAudioBackend(window) ?? SILENT_BACKEND,
    remember: (on) => {
      settings = changeSetting(storage, storedIsCurrent, settings, 'sound', on);
      storedIsCurrent = saveSettings(storage, settings);
    },
  });
  const soundControl = () => (sound.enabled ? createSoundControl(document, sound).element : undefined);

  // The seed comes from the browser here, in the shell; the core only ever uses the seeded generator.
  let seed = crypto.getRandomValues(new Uint32Array(1))[0];
  // Development mode only: a production build drops this branch and the debug module with it (R78).
  // MODE, not DEV: DEV follows NODE_ENV, which a test runner may set while it runs a production build.
  const debug = import.meta.env.MODE === 'development' ? await import('./app/debug.ts') : null;
  if (debug !== null) seed = debug.debugSeed(window.location.search) ?? seed;

  // A new game starts with the tutorial (R61).
  const store = createStore(createInitialState(seed, PARAMS, newGameOptions(flags)), PARAMS);
  // The game in play's own seed: a continued or loaded game brings its own.
  seedNow = () => store.state.seed;
  if (debug !== null) debug.installDebug(window as unknown as Record<string, unknown>, store, PARAMS);
  const command = createCommandFactory(randomWord());
  // The 3D view, made the first time play needs it; null where the browser has no WebGL2.
  let view: View3d | null = null;
  let viewTried = false;
  // The 3D world's code, once its chunk has loaded (R3).
  let view3d: View3dModule | null = null;
  let view3dRequested = false;
  let playing = false;
  // What has made 3D unavailable on this page, if anything; it never clears (R9).
  let fallback: Fallback | null = null;
  // Play has waited as long as it may for the garage's download, which is still on the way (R3).
  let viewLate = false;
  const mode = () => displayMode({ desk2d: settings.desk2d, fallback, loading: viewLate });
  // Each hire's desk in the garage, beside the station they work.
  const seatsOf = (state: GameState): StaffSeat[] => state.staff.members.map((m) => ({ id: m.id, name: m.name, station: PARAMS.staff.roles[m.role].station }));
  // The staff board on the wall (R55), worked out again only when a record it reads has changed.
  let boardFrom: readonly unknown[] = [];
  let board: readonly WallLine[] = [];
  const boardOf = (module: View3dModule, state: GameState): readonly WallLine[] => {
    const from = [state.staff, state.work.decisions, state.incidents, state.payments.items, state.disputes.items, state.settlement, state.clock.day, state.onboarding];
    if (from.some((x, i) => x !== boardFrom[i])) {
      boardFrom = from;
      board = module.wallLines(boardModel(state, PARAMS));
    }
    return board;
  };
  // The garage, or the office once the company has moved and the build has it (R56, R81).
  const spaceOf = (state: GameState): SpaceId => (inOffice(state) ? 'office' : 'garage');
  // Set once the pause rules exist, below.
  let onHiringScreen: (open: boolean) => void = () => {};
  let onRulesBuilder: (open: boolean) => void = () => {};
  const sceneOn = () => view !== null && playing && mode().scene === '3d';
  // Compact or full, from the viewport alone, in the 3D view and the 2D desk alike (R84). Through
  // each change the open panel keeps its place below the slim bar, which the compact layout fixes
  // over the top of the page (R88).
  const layout = createLayout(window, {
    openPanel: () => document.querySelector<HTMLElement>('main .panel:not([hidden])'),
    topCover: () => (document.documentElement.dataset.layout === 'compact' ? (document.querySelector('.slim-bar')?.getBoundingClientRect().bottom ?? 0) : 0),
  });
  // Set once the pause menu exists, below.
  let showMenu = () => {};
  let showSaveCode = () => {};
  const desk = createDesk(document, PARAMS, {
    layout,
    onPause: () => showMenu(),
    command,
    dispatch: (c) => void store.dispatch(c),
    // A station opened from the list: in 3D the player goes there too (R7).
    onStationOpen: (id) => {
      if (sceneOn()) view?.pick(id);
    },
    // A member of staff picked in the staff desks panel: in the office the player goes to them (R7, R56).
    onStaffOpen: (id) => {
      if (sceneOn()) view?.visitStaff(id);
    },
    onHiringScreen: (open) => onHiringScreen(open),
    onRulesBuilder: (open) => onRulesBuilder(open),
    soundControl: soundControl(),
  });
  // The state at each day's open, so an ended run can rewind to the previous business day (R40).
  const runEnd = createRunEnd(store, PARAMS, { newSeed: () => crypto.getRandomValues(new Uint32Array(1))[0], command, onboarding: flags.onboarding, reconciliationBreaks: flags.reconciliationBreaks, preArbitration: flags.preArbitration, officeMove: flags.officeMove });
  // The saved game, if there is one. Loading never writes; the first save of this visit does (R65, R68).
  // An older save is migrated in memory and its original kept until the next save (R69). A newer
  // build's save is left untouched, and this build plays and saves in its separate slots (R70).
  const found = loadGame(storage);
  const saved = gameOf(found);
  const saver = storage === null ? null : createSaver(storage, BUILD_ID, saved.kind === 'current' || saved.kind === 'backup' ? saved.position : null, saveKeysFor(found));
  // Every save goes through the tab saver: storage that is missing or full leaves the game in memory
  // with a warning and the save code (R71), and when the same save is open in two tabs only the one
  // the player made active last saves (R72). Play starting, a continue or a loaded code claims it.
  const tabSaver = createTabSaver(storage, saver, saveKeysFor(found));
  // Once the game has crashed nothing is saved, so the last save stays the last good one (R83).
  const autosave = createAutosave(store, PARAMS, (state, reason) => !crashed && (reason === 'start' ? tabSaver.claim(state) : tabSaver.save(state)));
  // Saves the game in play at once, taking the save over for this tab.
  const claimSave = () => {
    autosave.start();
    autosave.saveNow('start');
  };
  const saveNotice = createSaveNotice(document, PARAMS);
  // The warning when the game is not being saved: storage is off or full (R71), or another tab took
  // the save over (R72). It offers the save code, and in the second case to save this tab instead.
  // It waits in the notice slot with the rest of what the game raises (R86).
  const saveWarning = createSaveWarning(document, {
    openSaveCode: () => showSaveCode(),
    saveHere: () => claimSave(),
  });
  tabSaver.onChange((status) => saveWarning.update(status));
  const gameOver = createGameOver(document, runEnd);
  store.subscribe((state, events) => {
    gameOver.update(state, runEnd.rewindDay());
    // Money going wrong shakes the 3D view, unless reduced motion is on (R11).
    const strength = events.reduce((most, e) => Math.max(most, shakeFor(e)), 0);
    if (strength > 0) view?.shake(strength);
    view?.setSpace(spaceOf(state));
    view?.setStaff(seatsOf(state));
    if (view !== null && view3d !== null) view.setBoard(boardOf(view3d, state));
    sound.play(events);
  });
  const notes = notesHref(flags.launch);
  const notice = createTimeNotice(document, PARAMS, { notesHref: notes });
  const switchNotice = createSwitchNotice(document);
  // The sponsor bank's reviews and collateral top-ups, raised as they arrive (R37, R39, R86).
  // One notice for each, so a top-up at settlement and the review at that day's cutoff both wait.
  // Items shown in the same tick rank by the order they were added, so the review, the later word
  // on a day with both, is added last and offered first.
  const bankNotices = [createBankNotice(document, 'topUp'), createBankNotice(document, 'review')];
  store.subscribe((state) => {
    for (const n of bankNotices) n.update(state);
  });
  // New event feed entries wait in the notice slot too, as one item that opens the feed (R57, R86).
  const feedNotice = createFeedNotice(document, PARAMS, { openFeed: () => desk.openFeed() });
  store.subscribe((state) => feedNotice.update(state));

  // Defined below; the pause rules and settings call it once the view exists.
  let syncView = () => {};
  const loop = new FixedStepLoop({
    stepMs: DEFAULT_STEP_MS,
    maxFrameMs: DEFAULT_MAX_FRAME_MS,
    onStep: (ms) => store.advance(ms),
    onFrame: () => desk.update(store.state),
    scheduler: { request: (cb) => requestAnimationFrame(cb), cancel: (h) => cancelAnimationFrame(h) },
  });
  // Game time runs only while nothing holds it: the title screen, a menu or a hidden page (R16).
  const pause = new PauseController(
    (running) => {
      if (running && !crashed) loop.start();
      else loop.stop();
      syncView();
    },
    document.hidden ? ['title', 'hidden'] : ['title'],
  );
  pause.watchWorld(() => syncView());
  // The room tone plays while the world is live: in play, with no menu open and the page showing.
  const followSound = () => sound.setLive(playing && !crashed && pause.worldLive);
  pause.watchWorld(followSound);
  document.addEventListener('visibilitychange', () => (document.hidden ? pause.hold('hidden') : pause.release('hidden')));
  // Hiding is the last sure moment to save: a phone may kill a hidden tab without an unload event (R65).
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) autosave.saveNow('hidden');
  });
  window.addEventListener('pagehide', () => autosave.saveNow('hidden'));
  // Going back to a tab during play (showing it again, or focusing its window) makes it the most
  // recently active one, so if another tab took the save over meanwhile, this one takes it back and
  // the other stops (R72). It looks a moment later: the tab just left saves as it hides, and storage
  // reaches the other tabs a few milliseconds after, so claiming at once could write the same
  // generation as that save. Claiming above it keeps one owner.
  let returning: ReturnType<typeof setTimeout> | null = null;
  const returned = () => {
    if (returning !== null) clearTimeout(returning);
    returning = setTimeout(() => {
      returning = null;
      if (!document.hidden && tabSaver.needsClaim()) claimSave();
    }, RETURN_CLAIM_DELAY_MS);
  };
  document.addEventListener('visibilitychange', returned);
  window.addEventListener('focus', returned);
  // No game time passes while the hiring screen is open (R16).
  onHiringScreen = (open) => (open ? pause.hold('hiring') : pause.release('hiring'));
  // Nor while the rules builder is open (R16).
  onRulesBuilder = (open) => (open ? pause.hold('rules') : pause.release('rules'));
  // The desk is drawn each frame while time runs; while it is paused (the hiring screen open), a
  // command still changes the game, so it is drawn then too.
  store.subscribe((state) => {
    if (!pause.running) desk.update(state);
  });
  // The prompt to make the first hire, once hiring unlocks (R45).
  const hirePrompt = createHirePrompt(document, PARAMS, {
    command,
    dispatch: (c) => void store.dispatch(c),
    openHiring: () => desk.openHiring(),
  });
  store.subscribe((state) => hirePrompt.update(state));
  hirePrompt.update(store.state);
  // A staff decision that cost money raises an incident; the notice says so without stopping play (R53).
  const incidentNotice = createIncidentNotice(document, PARAMS, { openIncidents: () => desk.openIncidents() });
  store.subscribe((state) => incidentNotice.update(state));
  incidentNotice.update(store.state);
  // At the growth milestone the game offers the move to the office (R56).
  const officePrompt = createOfficePrompt(document, { command, dispatch: (c) => void store.dispatch(c) });
  store.subscribe((state) => officePrompt.update(state));
  officePrompt.update(store.state);
  // The first review after the first staff mistake shows the first-review report, which replaces
  // play until the player keeps playing; no game time passes while it shows (R16, R62).
  const shareDevice = browserDevice(navigator);
  const report = createReport(document, PARAMS, {
    command,
    dispatch: (c) => void store.dispatch(c),
    notesHref: notes,
    recordHref: recordHref(flags.launch),
    device: shareDevice,
  });
  const followReport = () => {
    report.update(store.state);
    if (firstReviewOpen(store.state) && store.state.bank.runEnd === null) pause.hold('report');
    else pause.release('report');
  };
  store.subscribe(followReport);
  followReport();
  // While a tutorial prompt shows, the core plays no time and the loop stops (R16).
  const tutorial = createTutorialCard(document, {
    command,
    dispatch: (c) => void store.dispatch(c),
    openStation: (id) => {
      if (sceneOn()) view?.pick(id);
      else desk.openStation(id);
    },
  });
  const followTutorial = () => {
    tutorial.update(store.state);
    if (tutorialPaused(store.state)) pause.hold('tutorial');
    else pause.release('tutorial');
  };
  store.subscribe(followTutorial);
  followTutorial();

  // What the game raises waits in the notice slot, in the bottom strip beside the Stations control,
  // so in the compact 3D layout nothing but the crosshair is drawn over the clear area (R85, R86).
  const noticeSlot = createNoticeSlot(document);
  noticeSlot.add(saveNotice.element, 'other');
  noticeSlot.add(saveWarning.element, 'other');
  noticeSlot.add(tutorial.element, 'prompt');
  noticeSlot.add(hirePrompt.element, 'prompt');
  noticeSlot.add(officePrompt.element, 'prompt');
  noticeSlot.add(incidentNotice.element, 'incident');
  noticeSlot.add(notice.element, 'other');
  for (const n of bankNotices) noticeSlot.add(n.element, 'bank');
  noticeSlot.add(feedNotice.element, 'other');
  const bottomStrip = createBottomStrip(document);
  bottomStrip.append(desk.stationsControl, noticeSlot.element);

  // Defined below: a loaded save code's game goes into play, with its company name in the pause menu.
  let loadCode: (state: GameState) => void = () => {};
  const menu = createPauseMenu(document, {
    saveCode: () =>
      createSaveCodePanel(document, {
        exportCode: () => exportCode(store.state),
        importCode,
        onLoad: (state) => loadCode(state),
        device: shareDevice,
        inPlay: true,
        idPrefix: 'menu-save-code',
      }),
    notesHref: notes,
    recordHref: recordHref(flags.launch),
    shareText: () => shareText(store.state),
    device: shareDevice,
    companyName: () => store.state.companyName,
    onOpen: () => pause.hold('menu'),
    onClose: () => pause.release('menu'),
    settings: () => ({
      settings,
      devicePrefersReducedMotion: motionQuery.matches,
      remembered: loaded.available,
      // What the governor has the 3D view drawing now, when there is one (R10).
      renderQuality: view === null ? null : describeQuality(view.renderQuality),
      onChange(key, value) {
        settings = changeSetting(storage, storedIsCurrent, settings, key, value);
        storedIsCurrent = saveSettings(storage, settings);
        applySettings();
        syncView();
      },
    }),
  });
  // Another tab saved the same game: this one stops saving and says so at once (R72).
  window.addEventListener('storage', (event) => {
    if (event.storageArea === storage) tabSaver.storageChanged(event.key, event.newValue);
  });
  // Another tab changed the record: follow it, so this tab's next change does not undo theirs.
  window.addEventListener('storage', (event) => {
    if (event.key !== SETTINGS_KEY || event.storageArea !== storage || !storedIsCurrent) return;
    settings = parseSettings(event.newValue);
    applySettings();
    sound.follow(settings.sound);
    syncView();
  });

  // The 3D view is made while the title screen is up, so setting up WebGL and its shaders never
  // eats into game time. It is shown and takes input only in play with 2D desk mode off, and draws
  // only while game time runs (R4, R16). Esc that the browser used to end pointer lock pauses all the same
  // (R5); if the page saw the key too, the menu is already open and this does nothing.
  const overlaySlot = document.createElement('div');
  overlaySlot.className = 'overlay-slot';
  // Play started before the 3D view could show: the title hold stays until it shows, or until it
  // is clear it will not (2D desk mode on, or no 3D on this page), so no game time is lost to a load.
  let titleAwaitsView = false;
  syncView = () => {
    if (crashed) return;
    if (!viewTried && !settings.desk2d && view3d === null && fallback === null) {
      if (!view3dRequested) {
        view3dRequested = true;
        // A browser with no WebGL2 is told so at once and never downloads the 3D world (R3, R9).
        if (!hasWebGL2(document)) fallback = 'no-webgl2';
        else
          void loadView3d().then((module) => {
            view3d = module;
            // The chunk could not be fetched, even on a second try: the 2D desk plays on and says why (R9).
            if (module === null) fallback = 'load-failed';
            syncView();
          });
      }
    } else if (!viewTried && !settings.desk2d && view3d !== null) {
      viewTried = true;
      view = view3d.createView3d(document, {
        panels: desk,
        fov: settings.fov,
        quality: settings.quality,
        reducedMotion: () => effectiveReducedMotion(settings, motionQuery.matches),
        touch,
        onEscape: () =>
          window.setTimeout(() => {
            if (!menu.open) menu.show();
          }, 100),
        // Lost and not back in 3 s: the 2D desk takes over the same game for the rest of the page.
        space: spaceOf(store.state),
        onContextGaveUp: () => {
          fallback = 'context-lost';
          noticeSlot.setIdle(null);
          view?.dispose();
          view = null;
          syncView();
        },
      });
      if (view !== null) {
        // The garage arrived after play went on at the 2D desk without it: it takes over now.
        viewLate = false;
        document.body.prepend(view.canvas);
        overlaySlot.append(view.overlay);
        // The walking prompt shows in the notice slot while nothing waits there (R86).
        const walkPrompt = walkPromptOf(view.overlay);
        if (walkPrompt !== null) noticeSlot.setIdle(walkPrompt);
        view.setStaff(seatsOf(store.state));
        view.setBoard(boardOf(view3d, store.state));
      } else {
        fallback = 'no-webgl2';
      }
    }
    const on = sceneOn();
    document.documentElement.dataset.scene = on ? '3d' : 'none';
    switchNotice.update(mode().reason);
    if (titleAwaitsView && (on || mode().scene === '2d' || viewTried)) {
      titleAwaitsView = false;
      releaseTitle();
    }
    if (view === null) return;
    if (on && view.canvas.hidden) view.draw();
    view.canvas.hidden = !on;
    overlaySlot.hidden = !on;
    view.setFov(settings.fov);
    view.setQuality(settings.quality);
    // A tutorial prompt waiting in the notice slot holds game time, not the world: the stick, a drag
    // and a click that captures the pointer still work while it waits (R16, R85).
    view.setRunning(on && pause.worldLive);
  };

  // What a crash stops: game time, the 3D view and its input, and the pointer the view captured.
  stopPlay = () => {
    loop.stop();
    playing = false;
    followSound();
    document.documentElement.dataset.scene = 'none';
    // The 3D view stops drawing and taking input for good, and leaves the page.
    const stopped = view;
    view = null;
    try {
      stopped?.dispose();
    } finally {
      stopped?.canvas.remove();
      // iOS WebKit has no pointer lock at all.
      if (document.pointerLockElement && typeof document.exitPointerLock === 'function') document.exitPointerLock();
    }
  };

  showMenu = () => menu.show();
  showSaveCode = () => menu.showSaveCode();

  // A game from a save code replaces the one in play, and is saved at once so the next visit
  // continues it; storage that refuses leaves it playable in memory all the same.
  loadCode = (state) => {
    runEnd.restart(state);
    desk.collapseStatus();
    // Loading a code makes this tab the one that saves (R72). From the title screen, play() saves it
    // as play starts.
    if (playing) claimSave();
    menu.close();
  };

  // Returns why the name was refused, and then play does not start.
  const play = (companyName: string): string | null => {
    if (companyName !== '') {
      const refused = store.dispatch(command('setCompanyName', { name: companyName })).find((e) => e.type === 'commandRejected');
      if (refused !== undefined) return `Choose another company name: the ${refused.reason}.`;
    }
    // The status starts collapsed whenever a game starts or continues, and that is never saved (R84).
    desk.collapseStatus();
    desk.update(store.state);
    // The bank's word already in a continued game is not news.
    for (const n of bankNotices) n.reset(store.state);
    feedNotice.reset(store.state);
    app.replaceChildren(switchNotice.element, bottomStrip, gameOver.element, report.element, desk.element, overlaySlot, menu.element);
    // The HUD shows the settlement cutoff from the first frame of play, so the one-time notice on
    // compressed time comes with it (R15). Panels that later show a window or deadline call it too.
    notice.deadlineShown();
    // Esc pauses (R5); while the menu is open the browser's own Esc closes it, and where the
    // browser has no modal dialog the menu's close does.
    document.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented || crashed) return;
      event.preventDefault();
      if (menu.open) menu.close();
      else menu.show();
    });
    playing = true;
    claimSave();
    // Game time waits for the garage while its chunk is still on the way (R3)...
    titleAwaitsView = true;
    syncView();
    // ...but not for long: past the wait the clock runs at the 2D desk, which says the garage is on
    // its way, and the garage takes over when it arrives.
    window.setTimeout(() => {
      if (!titleAwaitsView) return;
      viewLate = true;
      syncView();
    }, PLAY_WAIT_MS);
    followSound();
    return null;
  };

  // Game time starts once the garage is on screen: the first frame of a WebGL canvas can take a
  // moment to reach the screen, and that wait is not play. The 2D desk starts at once.
  function releaseTitle(): void {
    if (sceneOn()) requestAnimationFrame(() => requestAnimationFrame(() => pause.release('title')));
    else pause.release('title');
  }

  const continueGame = () => {
    // The save as it is now, not as the page found it: another tab may have saved the same game
    // since this title screen opened, and continuing takes the save over (R72).
    const now = loadGame(storage);
    const latest = saveKeysFor(now).meta === saveKeysFor(found).meta ? gameOf(now) : saved;
    const game = latest.kind === 'current' || latest.kind === 'backup' ? latest : saved;
    if (game.kind !== 'current' && game.kind !== 'backup') return;
    runEnd.restart(game.state);
    void play('');
    if (game.kind === 'backup') saveNotice.showBackup(game.state);
  };
  const title = createTitle(document, {
    canContinue: saved.kind === 'current' || saved.kind === 'backup',
    preview: !flags.launch,
    notesHref: notes,
    onStart: play,
    onContinue: () => continueGame(),
  });
  if (saved.kind === 'current' || saved.kind === 'backup') title.element.append(createContinueDetail(document, saved.state, PARAMS));
  // The sound control on the title screen too, so the choice is one tap before play starts (R14).
  const titleSound = soundControl();
  if (titleSound !== undefined) {
    const row = document.createElement('p');
    row.className = 'sound-row';
    row.append(titleSound);
    title.element.append(row);
  }
  if (found.kind === 'newer') title.element.append(createNewerSave(document));
  if (saved.kind === 'unreadable') title.element.append(createUnreadableSave(document, saved.code, shareDevice));
  // Carry on here a game copied as a save code in another browser (R66).
  title.element.append(
    createTitleSaveCode(document, {
      importCode,
      onLoad: (state) => {
        loadCode(state);
        void play('');
      },
      device: shareDevice,
      idPrefix: 'title-save-code',
    }),
  );
  app.replaceChildren(title.element);
  // The crash screen reloaded the page to pick the last save up again (R83).
  if (resume && (saved.kind === 'current' || saved.kind === 'backup')) continueGame();
  // After the title screen is drawn, so neither the 3D chunk's fetch nor its set-up delays it (R3).
  window.setTimeout(() => syncView(), 0);
}

/**
 * The crash recovery screen in place of everything else on the page (R83). It reads the last save
 * afresh, so it names what the reload will pick up. Nothing in it runs unless the player presses it.
 */
function showCrash(app: HTMLElement, error: unknown, seed: number | null, again: boolean): void {
  // Reading the save must not stop the screen from showing: a save that cannot be read is no save here.
  let lastSave: string | null = null;
  try {
    const saved = gameOf(loadGame(browserStorage()));
    if (saved.kind === 'current' || saved.kind === 'backup') lastSave = continueText(saved.state, PARAMS);
  } catch {
    lastSave = null;
  }
  const hasSave = lastSave !== null;
  const screen = createCrashScreen(document, {
    report: reportText({ error: errorText(error), build: BUILD_ID, browser: browserOf(navigator.userAgent), seed }),
    lastSave,
    again,
    onReload: () => {
      if (hasSave) markResume(sessionStore());
      window.location.reload();
    },
    // No resume mark: the fresh page stops at the title screen, which offers Continue, New game and a save code.
    onTitle: () => window.location.reload(),
    device: browserDevice(navigator),
  });
  app.replaceChildren(screen.element);
  screen.element.querySelector<HTMLElement>('h2')?.focus();
}

const app = document.getElementById('app');
if (app !== null) void boot(app);
