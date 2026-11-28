import './style.css';
import { createStore } from './app/dispatch.ts';
import { DEFAULT_MAX_FRAME_MS, DEFAULT_STEP_MS, FixedStepLoop } from './app/loop.ts';
import { flags } from './params/flags.ts';
import { PARAMS } from './params/params.ts';
import { createInitialState } from './sim/state.ts';
import { createDesk } from './ui/desk.ts';

// Entry point: the title lines, then the 2D desk with the HUD, driven by the fixed-step loop.
// Later tasks add the title screen flow, saving and the 3D view.
function line(tag: 'h1' | 'p', text: string, className?: string): HTMLElement {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className !== undefined) el.className = className;
  return el;
}

const app = document.getElementById('app');
if (app !== null) {
  // The seed comes from the browser here, in the shell; the core only ever uses the seeded generator.
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const store = createStore(createInitialState(seed, PARAMS), PARAMS);
  const desk = createDesk(document, PARAMS);
  desk.update(store.state);

  app.replaceChildren(
    line('h1', 'Fintech founder'),
    line('p', 'Start a payments company in a garage, then hire staff who run your rules.'),
    line('p', "Simplified: not any real processor's, card network's or bank's rules", 'label'),
    ...(flags.launch ? [] : [line('p', 'Preview build. Not launched yet.')]),
    desk.element,
  );

  const loop = new FixedStepLoop({
    stepMs: DEFAULT_STEP_MS,
    maxFrameMs: DEFAULT_MAX_FRAME_MS,
    onStep: (ms) => store.advance(ms),
    onFrame: () => desk.update(store.state),
    scheduler: { request: (cb) => requestAnimationFrame(cb), cancel: (h) => cancelAnimationFrame(h) },
  });
  // No game time passes while the page is hidden.
  const followVisibility = () => (document.hidden ? loop.stop() : loop.start());
  document.addEventListener('visibilitychange', followVisibility);
  followVisibility();
}
