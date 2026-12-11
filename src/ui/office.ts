// The office move (R56) on the desk: the prompt the game raises when the company reaches the growth
// milestone, waiting in the notice slot with the rest of what the game raises (R86), and the line
// in the station list that offers the move until it is made and then says where the company is.
// One command is made each time the move is offered, so a double tap moves once (R21).

import type { Command, CommandPayloads } from '../sim/core.ts';
import { hiresMade, officeOf } from '../sim/staff/milestone.ts';
import type { GameState } from '../sim/state.ts';

export const OFFICE_PROMPT_HEADING = 'Move to the office';

export interface OfficeActions {
  readonly command: <T extends 'moveToOffice' | 'dismissOfficePrompt'>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
}

/** Why the move is offered, and what the office brings. */
export function officePromptText(state: GameState): string {
  return `${hiresMade(state)} hires in, your team has outgrown the garage. In the office everyone gets a desk: walk up to anyone to see their queue, rules and recent decisions.`;
}

/** The station list's line for the office: offered, moved, or nothing to say (null). */
export function officeListText(state: GameState): string | null {
  const office = officeOf(state);
  if (!office.enabled || office.offered === null) return null;
  return office.moved === null ? 'Your team has outgrown the garage: a desk for everyone, and walk up to anyone to see their work.' : 'You are in the office: walk up to anyone to see their queue, rules and recent decisions.';
}

export interface OfficePrompt {
  readonly element: HTMLElement;
  update(state: GameState): void;
}

/** The prompt the game raises at the growth milestone: move now, or not yet. */
export function createOfficePrompt(doc: Document, actions: OfficeActions): OfficePrompt {
  const element = doc.createElement('aside');
  element.className = 'office-prompt';
  element.hidden = true;
  element.setAttribute('aria-labelledby', 'office-prompt-heading');
  const live = doc.createElement('div');
  live.setAttribute('role', 'status');
  const heading = doc.createElement('h2');
  heading.id = 'office-prompt-heading';
  heading.textContent = OFFICE_PROMPT_HEADING;
  const body = doc.createElement('p');
  live.append(heading, body);
  const move = doc.createElement('button');
  move.type = 'button';
  move.textContent = 'Move now';
  const later = doc.createElement('button');
  later.type = 'button';
  later.textContent = 'Not yet';
  const buttons = doc.createElement('div');
  buttons.className = 'actions';
  buttons.append(move, later);
  element.append(live, buttons);
  let moveCommand: Command | null = null;
  let laterCommand: Command | null = null;
  let shown = false;
  move.addEventListener('click', () => {
    if (moveCommand !== null) actions.dispatch(moveCommand);
  });
  later.addEventListener('click', () => {
    if (laterCommand !== null) actions.dispatch(laterCommand);
  });
  return {
    element,
    update(state) {
      const show = officeOf(state).prompt && state.bank.runEnd === null;
      if (show === shown) return;
      shown = show;
      element.hidden = !show;
      if (show) {
        body.textContent = officePromptText(state);
        moveCommand = actions.command('moveToOffice', {});
        laterCommand = actions.command('dismissOfficePrompt', {});
      } else {
        moveCommand = null;
        laterCommand = null;
      }
    },
  };
}

export interface OfficeListItem {
  readonly element: HTMLElement;
  update(state: GameState): void;
}

/** The station list's Office line: hidden until the move is offered; its button moves the company. */
export function createOfficeListItem(doc: Document, actions: OfficeActions): OfficeListItem {
  const element = doc.createElement('li');
  element.hidden = true;
  const name = doc.createElement('strong');
  name.textContent = 'Office';
  const text = doc.createElement('span');
  const move = doc.createElement('button');
  move.type = 'button';
  move.textContent = 'Move to the office';
  element.append(name, doc.createTextNode(' · '), text, doc.createTextNode(' '), move);
  let moveCommand: Command | null = null;
  move.addEventListener('click', () => {
    if (moveCommand !== null) actions.dispatch(moveCommand);
  });
  return {
    element,
    update(state) {
      const line = officeListText(state);
      element.hidden = line === null;
      if (line !== null && text.textContent !== line) text.textContent = line;
      const offered = line !== null && officeOf(state).moved === null;
      move.hidden = !offered;
      if (offered && moveCommand === null) moveCommand = actions.command('moveToOffice', {});
      if (!offered) moveCommand = null;
    },
  };
}
