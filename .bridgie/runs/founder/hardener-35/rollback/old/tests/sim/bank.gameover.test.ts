// The end-of-run screen and its way on (R40), on a minimal stand-in document and a real store and
// core: the screen appears when the core ends the run, names the cause and the chain as text,
// takes focus, offers a rewind to the start of the previous business day only when that start is
// kept, and its buttons rewind or start a new game in the store, keeping the company name.
import { describe, expect, it } from 'vitest';
import { createCommandFactory, createStore, type Store } from '../../src/app/dispatch.ts';
import { createRunEnd } from '../../src/app/rewind.ts';
import { PARAMS } from '../../src/params/params.ts';
import { balance } from '../../src/sim/ledger.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
// The run can end only after the first hire (R41); these tests are about how it ends.
import { createGameOver, gameOverModel } from '../../src/ui/gameover.ts';
import { hired, setCash } from './bank.fixtures.ts';

const P = PARAMS;
const DAY_MS = P.clock.realMsPerBusinessDay;

class FakeElement {
  hidden = false;
  textContent = '';
  id = '';
  className = '';
  type = '';
  tabIndex = 0;
  focused = 0;
  children: FakeElement[] = [];
  readonly attributes = new Map<string, string>();
  private readonly listeners = new Map<string, (() => void)[]>();
  readonly tagName: string;
  constructor(tagName: string) {
    this.tagName = tagName;
  }
  setAttribute(name: string, value: string) {
    this.attributes.set(name, value);
  }
  append(...nodes: FakeElement[]) {
    this.children.push(...nodes);
  }
  replaceChildren(...nodes: FakeElement[]) {
    this.children = [...nodes];
  }
  addEventListener(type: string, listener: () => void) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  focus() {
    this.focused += 1;
  }
  click() {
    for (const l of this.listeners.get('click') ?? []) l();
  }
  find(tag: string): FakeElement[] {
    return this.children.flatMap((c) => [...(c.tagName === tag ? [c] : []), ...c.find(tag)]);
  }
}

const doc = { createElement: (tag: string) => new FakeElement(tag) } as unknown as Document;

/** The shell's wiring, as main.ts makes it: day starts first, then the screen drawn on every change. */
function shell(initial: GameState) {
  const store = createStore(initial, P);
  const command = createCommandFactory('go');
  const seeds = [4242, 4343];
  const runEnd = createRunEnd(store, P, { newSeed: () => seeds.shift()!, command });
  const gameOver = createGameOver(doc, runEnd);
  store.subscribe((state) => gameOver.update(state, runEnd.rewindDay()));
  const el = gameOver.element as unknown as FakeElement;
  const [heading] = el.find('h2');
  const [rewind, fresh] = el.find('button');
  return { store, command, runEnd, el, heading, rewind, fresh, list: () => el.find('ol')[0].children.map((li) => li.textContent) };
}

/** Plays whole days in the loop's 50 ms steps. */
function play(store: Store, days: number) {
  for (let ms = 0; ms < days * DAY_MS; ms += 50) store.advance(50);
}

/** Ends the run at the first settlement of the current day: cash a penny short of the £500 collateral. */
function endAtSettlement(s: ReturnType<typeof shell>) {
  s.store.replace(setCash(s.store.state, 49_999));
  s.store.dispatch(s.command('runSettlement', {}));
}

describe('the end-of-run screen (R40)', () => {
  it('is a hidden alert dialog with its heading as its label while the run goes on', () => {
    const s = shell(hired(createInitialState(1, P)));
    expect(s.el.hidden).toBe(true);
    expect(s.el.attributes.get('role')).toBe('alertdialog');
    expect(s.el.attributes.get('aria-labelledby')).toBe(s.heading.id);
    expect(s.heading.tabIndex).toBe(-1);
    expect(s.fresh.textContent).toBe('New game');
    play(s.store, 1);
    expect(s.el.hidden).toBe(true);
    expect(s.runEnd.rewindDay()).toBeNull();
  });

  it('shows the cause and the chain as text, takes focus once, and offers the rewind to the previous day', () => {
    const s = shell(hired(createInitialState(1, P)));
    s.store.dispatch(s.command('setCompanyName', { name: 'Acme <b>Pay</b>' }));
    play(s.store, 2);
    expect(s.store.state.clock).toEqual({ day: 3, msIntoDay: 0 });
    endAtSettlement(s);
    const end = s.store.state.bank.runEnd!;
    expect(end).toMatchObject({ day: 3, cause: 'cashShortfall' });
    const model = gameOverModel(s.store.state)!;
    expect(s.el.hidden).toBe(false);
    expect(s.heading.textContent).toBe(model.heading);
    expect(s.heading.textContent).toBe('The run has ended: Day 3 · 09:00');
    expect(s.el.find('p')[0].textContent).toBe('Cash could not cover a collateral top-up to the sponsor bank: £500.00 needed, £499.99 in cash.');
    expect(s.list()).toEqual(model.chain);
    expect(s.list().at(-1)).toBe('Day 3 · 09:00 — Not covered: a collateral top-up to the sponsor bank, £500.00 against £499.99 in cash.');
    expect(s.rewind.hidden).toBe(false);
    expect(s.rewind.textContent).toBe('Rewind to the start of day 2');
    expect(s.runEnd.rewindDay()).toBe(2);
    expect(s.heading.focused).toBe(1);
    // A later change that leaves the end as it was does not redraw it or take focus again.
    s.store.dispatch(s.command('runSettlement', {}));
    expect(s.heading.focused).toBe(1);
  });

  it('rewinds to the start of the previous business day, keeping the company name, and plays on', () => {
    const s = shell(hired(createInitialState(1, P)));
    s.store.dispatch(s.command('setCompanyName', { name: 'Acme' }));
    play(s.store, 2);
    endAtSettlement(s);
    s.rewind.click();
    const st = s.store.state;
    expect(st.clock).toEqual({ day: 2, msIntoDay: 0 });
    expect(st.bank.runEnd).toBeNull();
    expect(st.companyName).toBe('Acme');
    expect(balance(st.ledger, 'cash')).toBe(500_000);
    expect(s.el.hidden).toBe(true);
    // Play goes on from there, and a second end on day 2 rewinds to day 1 with the name kept.
    endAtSettlement(s);
    expect(s.store.state.bank.runEnd).toMatchObject({ day: 2 });
    expect(s.rewind.textContent).toBe('Rewind to the start of day 1');
    s.rewind.click();
    expect(s.store.state.clock).toEqual({ day: 1, msIntoDay: 0 });
    expect(s.store.state.companyName).toBe('Acme');
  });

  it('rewinds a run that ends on day 1 to the start of day 1 with the name typed at the open (finding: name lost)', () => {
    const s = shell(hired(createInitialState(1, P)));
    s.store.dispatch(s.command('setCompanyName', { name: 'Acme' }));
    endAtSettlement(s);
    expect(s.store.state.bank.runEnd).toMatchObject({ day: 1 });
    expect(s.rewind.textContent).toBe('Rewind to the start of day 1');
    s.rewind.click();
    expect(s.store.state.companyName).toBe('Acme');
    expect(s.store.state.clock).toEqual({ day: 1, msIntoDay: 0 });
    // A new game after that keeps the name too.
    endAtSettlement(s);
    s.fresh.click();
    expect(s.store.state.companyName).toBe('Acme');
  });

  it('hides the rewind when the previous day’s start is no longer kept, and does nothing if pressed', () => {
    const s = shell(hired(createInitialState(1, P)));
    play(s.store, 1);
    const ended = setCash(s.store.state, 49_999);
    // A state that ended its run on day 9, whose day 8 start was never seen.
    s.store.replace({ ...ended, bank: { ...ended.bank, runEnd: { day: 9, minute: 600, cause: 'cashShortfall', debit: { what: 'collateral', memo: 'm', amount: 50_000, cashBefore: 49_999, postingId: null }, period: null, chain: [] } } });
    expect(s.el.hidden).toBe(false);
    expect(s.rewind.hidden).toBe(true);
    expect(s.rewind.textContent).toBe('');
    expect(s.runEnd.rewindDay()).toBeNull();
    const before = s.store.state;
    s.rewind.click();
    expect(s.store.state).toBe(before);
  });

  it('starts a new game from a fresh seed with the same company name, and hides the screen', () => {
    const s = shell(hired(createInitialState(1, P)));
    s.store.dispatch(s.command('setCompanyName', { name: 'Acme' }));
    play(s.store, 1);
    endAtSettlement(s);
    s.fresh.click();
    const st = s.store.state;
    expect(st.seed).toBe(4242);
    expect(st.clock).toEqual({ day: 1, msIntoDay: 0 });
    expect(st.companyName).toBe('Acme');
    expect(st.bank.runEnd).toBeNull();
    expect(s.el.hidden).toBe(true);
    // The new game's day starts begin again from its first state.
    endAtSettlement(s);
    s.rewind.click();
    expect(s.store.state.seed).toBe(4242);
    expect(s.store.state.clock).toEqual({ day: 1, msIntoDay: 0 });
  });

  it('rewinds once when Rewind is pressed twice in a row (a repeated click)', () => {
    const s = shell(hired(createInitialState(1, P)));
    play(s.store, 2);
    endAtSettlement(s);
    s.rewind.click();
    const once = s.store.state;
    expect(once.clock).toEqual({ day: 2, msIntoDay: 0 });
    s.rewind.click();
    expect(s.store.state).toBe(once);
    expect(s.runEnd.rewindDay()).toBeNull();
  });

  it('starts a new game with no name when none was typed', () => {
    const s = shell(hired(createInitialState(1, P)));
    endAtSettlement(s);
    s.fresh.click();
    expect(s.store.state.companyName).toBe('');
    expect(s.store.state.appliedCommandIds).toEqual([]);
  });
});
