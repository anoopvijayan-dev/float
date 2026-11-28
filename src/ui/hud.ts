// The heads-up display shown during play (R13, R17 in part): the day and time, the next cutoff and
// cash. Cash is summed from the ledger every time it is drawn (R19), never kept on the side.

import type { Params } from '../params/params.ts';
import { minuteOfDay } from '../sim/clock.ts';
import { balance } from '../sim/ledger.ts';
import type { GameState } from '../sim/state.ts';
import { formatClockTime, formatGameTime, formatMoney } from './format.ts';

export interface HudModel {
  readonly time: string;
  readonly cutoff: string;
  readonly cash: string;
}

export function hudModel(state: GameState, params: Params): HudModel {
  const minute = minuteOfDay(state.clock, params.clock);
  const left = params.clock.cutoffMinute - minute;
  return {
    time: formatGameTime(state.clock.day, minute),
    cutoff: `${formatClockTime(params.clock.cutoffMinute)} (in ${Math.floor(left / 60)}h ${String(left % 60).padStart(2, '0')}m)`,
    cash: formatMoney(balance(state.ledger, 'cash')),
  };
}

const ROWS: readonly { key: keyof HudModel; label: string }[] = [
  { key: 'time', label: 'Time' },
  { key: 'cutoff', label: 'Settlement cutoff' },
  { key: 'cash', label: 'Cash' },
];

export interface Hud {
  readonly element: HTMLElement;
  update(state: GameState): void;
}

export function createHud(doc: Document, params: Params): Hud {
  const element = doc.createElement('section');
  element.className = 'hud';
  element.setAttribute('aria-label', 'Status');
  const list = doc.createElement('dl');
  const values = new Map<keyof HudModel, HTMLElement>();
  for (const row of ROWS) {
    // Each value follows its term; that pairing is also how the tests find it.
    const dt = doc.createElement('dt');
    dt.textContent = row.label;
    const dd = doc.createElement('dd');
    values.set(row.key, dd);
    list.append(dt, dd);
  }
  element.append(list);
  return {
    element,
    update(state) {
      const model = hudModel(state, params);
      for (const [key, dd] of values) if (dd.textContent !== model[key]) dd.textContent = model[key];
    },
  };
}
