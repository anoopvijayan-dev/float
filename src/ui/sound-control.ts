// The sound control (R14): one button that turns the sound on or off with one tap or click. Its
// name is Sound and it says whether it is pressed, and it shows the state as a word and an icon,
// never colour alone (R12). Every control on the page follows the one sound model, so the title
// screen's and the status's never disagree.

import type { Sound } from '../app/sound.ts';

export const SOUND_CONTROL_NAME = 'Sound';

export interface SoundControl {
  readonly element: HTMLButtonElement;
}

export function createSoundControl(doc: Document, sound: Sound): SoundControl {
  const element = doc.createElement('button');
  element.type = 'button';
  element.className = 'sound-control';
  const icon = doc.createElement('span');
  icon.className = 'sound-icon';
  icon.setAttribute('aria-hidden', 'true');
  const name = doc.createElement('span');
  name.textContent = SOUND_CONTROL_NAME;
  // The state in words for the eye; a screen reader hears it as pressed or not.
  const state = doc.createElement('span');
  state.className = 'sound-state';
  state.setAttribute('aria-hidden', 'true');
  element.append(icon, name, state);
  const show = (on: boolean) => {
    element.setAttribute('aria-pressed', String(on));
    element.dataset.sound = on ? 'on' : 'off';
    state.textContent = on ? 'On' : 'Off';
  };
  element.addEventListener('click', () => sound.toggle());
  sound.onChange(show);
  show(sound.on);
  return { element };
}
