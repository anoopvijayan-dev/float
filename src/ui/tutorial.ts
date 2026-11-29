// The tutorial prompt (R61). While the game shows a tutorial prompt, this card says what the job is
// and offers two buttons: one to close the prompt (and, for a job, open its station, as the
// player's own tap), and one to skip the rest of the tutorial. The clock stops while a prompt shows
// (R16): the core plays no time, and the shell holds its pause for the tutorial. Shown as text only.
// The card is non-modal, as the time notice: it never takes focus from play.

import type { Command, CommandPayloads, CommandType } from '../sim/core.ts';
import type { GameState } from '../sim/state.ts';
import { PROMPTS, TUTORIAL_STEPS, type PromptText, type TutorialPrompt } from '../sim/tutorial.ts';

export const SKIP_LABEL = 'Skip tutorial';

export interface PromptModel {
  readonly prompt: TutorialPrompt;
  readonly heading: string;
  /** "Tutorial", or "Tutorial · step 2 of 3". */
  readonly kicker: string;
  readonly body: string;
  /** What the button that closes the prompt says. */
  readonly closeLabel: string;
  readonly station: PromptText['station'];
}

/** What the card shows for the prompt showing now, or null when none shows. */
export function promptModel(state: GameState): PromptModel | null {
  const { tutorial } = state;
  // Once the run has ended no command applies, so a prompt left showing could not be closed: hide it.
  if (!tutorial.active || tutorial.prompt === null || state.bank.runEnd !== null) return null;
  const prompt = tutorial.prompt;
  const text = PROMPTS[prompt];
  const n = prompt === 'welcome' ? 0 : TUTORIAL_STEPS.indexOf(prompt) + 1;
  return {
    prompt,
    heading: text.heading,
    kicker: n === 0 ? 'Tutorial' : `Tutorial · step ${n} of ${TUTORIAL_STEPS.length}`,
    body: text.body,
    closeLabel: text.station === null ? 'Start the tutorial' : 'Show me',
    station: text.station,
  };
}

export interface TutorialActions {
  readonly command: <T extends CommandType>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
  /** Opens a station's panel, moving the player there in 3D (R7). */
  readonly openStation: (id: NonNullable<PromptText['station']>) => void;
}

export interface TutorialCard {
  readonly element: HTMLElement;
  update(state: GameState): void;
}

export function createTutorialCard(doc: Document, actions: TutorialActions): TutorialCard {
  const element = doc.createElement('aside');
  element.className = 'tutorial';
  element.hidden = true;
  element.setAttribute('aria-labelledby', 'tutorial-heading');
  const kicker = doc.createElement('p');
  kicker.className = 'kicker';
  const heading = doc.createElement('h2');
  heading.id = 'tutorial-heading';
  const body = doc.createElement('p');
  // Announced when a prompt appears, without taking focus.
  const live = doc.createElement('div');
  live.setAttribute('role', 'status');
  live.append(kicker, heading, body);
  const close = doc.createElement('button');
  close.type = 'button';
  const skip = doc.createElement('button');
  skip.type = 'button';
  skip.textContent = SKIP_LABEL;
  const buttons = doc.createElement('div');
  buttons.className = 'actions';
  buttons.append(close, skip);
  element.append(live, buttons);

  // Each prompt's buttons make their commands once, when it is drawn, so a double tap applies once (R21).
  let shown: TutorialPrompt | null = null;
  let onClose = () => {};
  let onSkip = () => {};
  close.addEventListener('click', () => onClose());
  skip.addEventListener('click', () => onSkip());

  return {
    element,
    update(state) {
      const model = promptModel(state);
      const prompt = model?.prompt ?? null;
      if (prompt === shown) return;
      shown = prompt;
      element.hidden = model === null;
      if (model === null) {
        onClose = () => {};
        onSkip = () => {};
        return;
      }
      kicker.textContent = model.kicker;
      heading.textContent = model.heading;
      body.textContent = model.body;
      close.textContent = model.closeLabel;
      const dismiss = actions.command('dismissTutorialPrompt', { step: model.prompt });
      const skipAll = actions.command('skipTutorial', {});
      onClose = () => {
        actions.dispatch(dismiss);
        if (model.station !== null) actions.openStation(model.station);
      };
      onSkip = () => actions.dispatch(skipAll);
    },
  };
}
