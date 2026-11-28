// The minimal 2D desk: the HUD and the list of stations. Station panels arrive with their systems.

import type { Params } from '../params/params.ts';
import type { GameState } from '../sim/state.ts';
import { createHud } from './hud.ts';
import { STATIONS } from './stations.ts';

export interface Desk {
  readonly element: HTMLElement;
  update(state: GameState): void;
}

export function createDesk(doc: Document, params: Params): Desk {
  const element = doc.createElement('section');
  element.className = 'desk';
  element.setAttribute('aria-label', 'Desk');
  const hud = createHud(doc, params);
  const heading = doc.createElement('h2');
  heading.textContent = 'Stations';
  const list = doc.createElement('ul');
  for (const station of STATIONS) {
    const item = doc.createElement('li');
    const name = doc.createElement('strong');
    name.textContent = station.name;
    item.append(name, doc.createTextNode(` · ${station.job} No work yet.`));
    list.append(item);
  }
  element.append(hud.element, heading, list);
  return { element, update: (state) => hud.update(state) };
}
