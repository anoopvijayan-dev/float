import './style.css';
import { flags } from './params/flags.ts';

// Scaffold entry point: later tasks mount the title screen, the 2D desk mode and the 3D view here.
function line(tag: 'h1' | 'p', text: string, className?: string): HTMLElement {
  const el = document.createElement(tag);
  el.textContent = text;
  if (className !== undefined) el.className = className;
  return el;
}

const app = document.getElementById('app');
if (app !== null) {
  app.replaceChildren(
    line('h1', 'Fintech founder'),
    line('p', 'Start a payments company in a garage, then hire staff who run your rules.'),
    line('p', "Simplified: not any real processor's, card network's or bank's rules", 'label'),
    ...(flags.launch ? [] : [line('p', 'Preview build. Not launched yet.')]),
  );
}
