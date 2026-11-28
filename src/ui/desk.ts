// The 2D desk: the HUD, the list of stations and their work panels. The authorisation queue opens
// from its station; the other stations' panels arrive with their systems.

import type { Params } from '../params/params.ts';
import { authorisationQueue } from '../sim/payments.ts';
import type { GameState } from '../sim/state.ts';
import { createHud } from './hud.ts';
import { createAuthPanel, type AuthPanelOptions } from './panels/auth.ts';
import { STATIONS } from './stations.ts';

export interface Desk {
  readonly element: HTMLElement;
  update(state: GameState): void;
}

export function backlogText(waiting: number): string {
  return waiting === 0 ? 'Nothing waiting.' : `${waiting} waiting.`;
}

export function createDesk(doc: Document, params: Params, actions: AuthPanelOptions): Desk {
  const element = doc.createElement('section');
  element.className = 'desk';
  element.setAttribute('aria-label', 'Desk');
  const hud = createHud(doc, params);
  const heading = doc.createElement('h2');
  heading.textContent = 'Stations';
  const list = doc.createElement('ul');
  list.className = 'stations';
  const auth = createAuthPanel(doc, params, actions);
  const backlog = doc.createElement('span');
  for (const station of STATIONS) {
    const item = doc.createElement('li');
    const name = doc.createElement('strong');
    name.textContent = station.name;
    item.append(name, doc.createTextNode(` · ${station.job} `));
    if (station.id === 'authorisation') {
      const toggle = doc.createElement('button');
      toggle.type = 'button';
      toggle.textContent = 'Open';
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-controls', auth.element.id);
      toggle.setAttribute('aria-label', `Open ${station.name}`);
      toggle.addEventListener('click', () => {
        auth.setOpen(!auth.open);
        toggle.textContent = auth.open ? 'Close' : 'Open';
        toggle.setAttribute('aria-label', `${auth.open ? 'Close' : 'Open'} ${station.name}`);
        toggle.setAttribute('aria-expanded', String(auth.open));
      });
      item.append(backlog, toggle);
    } else {
      item.append(doc.createTextNode('No work yet.'));
    }
    list.append(item);
  }
  element.append(hud.element, heading, list, auth.element);
  return {
    element,
    update(state) {
      hud.update(state);
      const text = backlogText(authorisationQueue(state).length);
      if (backlog.textContent !== text) backlog.textContent = text;
      auth.update(state);
    },
  };
}
