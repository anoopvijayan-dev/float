// Share my result and the links on the first-review report and the pause menu (R63): the text is
// short, carries the game's link, and holds nothing personal beyond the company name the player
// typed; the share sheet is used where the device has one, the clipboard otherwise, and a box to
// copy from when neither works. The screens themselves are driven in share.e2e.ts and report.e2e.ts.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import type { BankReview } from '../../src/sim/bank.ts';
import { EMPTY_LEDGER, post } from '../../src/sim/ledger.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import type { FirstReviewReport } from '../../src/sim/story.ts';
import {
  GAME_URL,
  LINKEDIN_LINK_TEXT,
  MAKER_LINKEDIN_URL,
  RECORD_LINK_TEXT,
  SHARE_MESSAGES,
  createLinks,
  createShareControl,
  recordHref,
  shareResult,
  shareText,
  type ShareDevice,
} from '../../src/ui/share.ts';
import { NOTES_LINK_TEXT } from '../../src/ui/title.ts';
import { member } from '../sim/bank.fixtures.ts';

const P = PARAMS;

const REVIEW: BankReview = {
  period: 2,
  fromDay: 4,
  toDay: 6,
  chargebacks: 3,
  settled: 120,
  ratioBps: 250,
  applies: false,
  band: 'standard',
  day: 6,
  minute: P.clock.cutoffMinute,
  outcome: 'pass',
  excessiveInARow: 0,
  thresholds: { earlyWarningBps: 65, excessiveBps: 90, minChargebacks: 5, terminateAfterExcessive: 2 },
  fine: 0,
  finePostingId: null,
  deferredFrom: null,
};

const REPORT: FirstReviewReport = {
  review: REVIEW,
  firstIncidentId: 'inc-1',
  settledPayments: 214,
  settledVolume: 1_234_567,
  margin: 18_250,
  chargebackLosses: { fraud: 0, goodsNotReceived: 0, notAsDescribed: 0, duplicate: 0, creditNotProcessed: 0 },
  fines: 0,
  totalLosses: 0,
  reservesHeld: 0,
  collateralHeld: 0,
  collateralRequired: null,
  costliest: null,
  open: true,
};

/** A run on `day` with `cash` pence in cash, `staff` hires, the company name and maybe a first review. */
function run(options: { day?: number; cash?: number; staff?: number; name?: string; report?: FirstReviewReport | null }): GameState {
  const s = createInitialState(1, P);
  const cash = options.cash ?? 0;
  const ledger =
    cash === 0
      ? EMPTY_LEDGER
      : post(EMPTY_LEDGER, {
          day: 1,
          minute: P.clock.openMinute,
          memo: 'test',
          lines: [
            { account: 'cash', amount: cash },
            { account: 'founderLoan', amount: -cash },
          ],
        }).ledger;
  const members = Array.from({ length: options.staff ?? 0 }, (_, i) => member({ id: `staff-${i + 1}`, name: `Staff ${i + 1}`, role: 'paymentsAnalyst' }));
  return {
    ...s,
    ledger,
    clock: { ...s.clock, day: options.day ?? 1 },
    staff: { ...s.staff, members },
    companyName: options.name ?? '',
    story: { ...s.story, firstReview: options.report ?? null },
  };
}

describe('share my result text (R63)', () => {
  it('says the day, cash and staff, with the game link, and no company name when none was typed', () => {
    expect(shareText(run({ day: 7, cash: 124_000, staff: 2 }))).toBe(
      `My payments company reached day 7 in Fintech founder with £1,240.00 in cash and 2 staff. Run your own: ${GAME_URL}`,
    );
  });

  it('puts the typed company name first, once, and nothing else of the player’s', () => {
    const text = shareText(run({ day: 1, cash: 5, staff: 1, name: 'Kept Ltd' }));
    expect(text).toBe(`Kept Ltd reached day 1 in Fintech founder with £0.05 in cash and 1 staff. Run your own: ${GAME_URL}`);
    expect(text.split('Kept Ltd')).toHaveLength(2);
  });

  it('shows negative cash with its sign', () => {
    expect(shareText(run({ day: 3, cash: -2_500, staff: 0 }))).toBe(
      `My payments company reached day 3 in Fintech founder with −£25.00 in cash and 0 staff. Run your own: ${GAME_URL}`,
    );
  });

  it('adds the first sponsor bank review’s outcome and chargeback ratio once the report is raised', () => {
    const base = `My payments company reached day 6 in Fintech founder with £0.00 in cash and 1 staff.`;
    const at = (review: Partial<BankReview>) => shareText(run({ day: 6, staff: 1, report: { ...REPORT, review: { ...REVIEW, ...review } } }));
    expect(at({})).toBe(`${base} First sponsor bank review: passed, chargeback ratio 2.50%. Run your own: ${GAME_URL}`);
    expect(at({ outcome: 'warning' })).toBe(`${base} First sponsor bank review: a warning, chargeback ratio 2.50%. Run your own: ${GAME_URL}`);
    expect(at({ outcome: 'fine' })).toBe(`${base} First sponsor bank review: a fine, chargeback ratio 2.50%. Run your own: ${GAME_URL}`);
    expect(at({ outcome: 'termination' })).toBe(`${base} First sponsor bank review: terminated, chargeback ratio 2.50%. Run your own: ${GAME_URL}`);
    expect(at({ outcome: 'terminationDeferred' })).toBe(
      `${base} First sponsor bank review: termination deferred, chargeback ratio 2.50%. Run your own: ${GAME_URL}`,
    );
    expect(at({ ratioBps: null })).toBe(`${base} First sponsor bank review: passed, no payments settled. Run your own: ${GAME_URL}`);
    expect(at({ ratioBps: 0 })).toBe(`${base} First sponsor bank review: passed, chargeback ratio 0.00%. Run your own: ${GAME_URL}`);
  });

  it('keeps the review in the text after the player keeps playing', () => {
    expect(shareText(run({ day: 9, staff: 1, report: { ...REPORT, open: false } }))).toContain('First sponsor bank review: passed');
  });

  it('links the site root, where the launched game is served (R79)', () => {
    expect(GAME_URL).toBe('https://anoopvijayan-dev.github.io/float/');
  });
});

describe('sharing the text (R63)', () => {
  const TEXT = 'result text';

  it('opens the share sheet where the device has one, with the text only', async () => {
    const calls: unknown[] = [];
    const copied: string[] = [];
    const device: ShareDevice = {
      share: async (data) => void calls.push(data),
      clipboard: { writeText: async (t) => void copied.push(t) },
    };
    expect(await shareResult(device, TEXT)).toBe('shared');
    expect(calls).toEqual([{ text: TEXT }]);
    expect(copied).toEqual([]);
  });

  it('says nothing more when the player closes the share sheet, and copies nothing', async () => {
    const copied: string[] = [];
    const device: ShareDevice = {
      share: () => Promise.reject(new DOMException('closed', 'AbortError')),
      clipboard: { writeText: async (t) => void copied.push(t) },
    };
    expect(await shareResult(device, TEXT)).toBe('cancelled');
    expect(copied).toEqual([]);
  });

  it('copies the text when the share sheet fails for another reason', async () => {
    const copied: string[] = [];
    const device: ShareDevice = {
      share: () => Promise.reject(new DOMException('no', 'NotAllowedError')),
      clipboard: { writeText: async (t) => void copied.push(t) },
    };
    expect(await shareResult(device, TEXT)).toBe('copied');
    expect(copied).toEqual([TEXT]);
  });

  it('copies the text where there is no share sheet', async () => {
    const copied: string[] = [];
    expect(await shareResult({ clipboard: { writeText: async (t) => void copied.push(t) } }, TEXT)).toBe('copied');
    expect(copied).toEqual([TEXT]);
  });

  it('falls back to a box to copy from when the clipboard refuses or is missing', async () => {
    expect(await shareResult({ clipboard: { writeText: () => Promise.reject(new Error('denied')) } }, TEXT)).toBe('unavailable');
    expect(await shareResult({}, TEXT)).toBe('unavailable');
  });

  it('has a message for every outcome, and none for a closed share sheet', () => {
    expect(SHARE_MESSAGES).toEqual({
      shared: 'Shared.',
      copied: 'Copied your result. Paste it anywhere.',
      cancelled: '',
      unavailable: 'Copy your result from the box below.',
    });
  });
});

class FakeElement {
  hidden = false;
  textContent = '';
  className = '';
  type = '';
  href = '';
  target = '';
  rel = '';
  value = '';
  readOnly = false;
  id = '';
  htmlFor = '';
  readonly children: FakeElement[] = [];
  readonly attributes = new Map<string, string>();
  private readonly listeners = new Map<string, (() => unknown)[]>();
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
  addEventListener(type: string, listener: () => unknown) {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
  }
  async click() {
    for (const l of this.listeners.get('click') ?? []) await l();
  }
  select() {}
  focus() {}
  find(tag: string): FakeElement[] {
    return this.children.flatMap((c) => [...(c.tagName === tag ? [c] : []), ...c.find(tag)]);
  }
}

const doc = { createElement: (tag: string) => new FakeElement(tag) } as unknown as Document;

describe('the links (R63)', () => {
  it('puts the record beside the notes: under /play/ before launch, at the root after (R80)', () => {
    expect(recordHref(false)).toBe('../record/');
    expect(recordHref(true)).toBe('record/');
  });

  it('links the notes, the record and the maker’s LinkedIn profile, each opening beside the game', () => {
    const list = createLinks(doc, { notesHref: '../notes/', recordHref: '../record/' }) as unknown as FakeElement;
    const links = list.find('a').map((a) => [a.textContent, a.href, a.target, a.rel]);
    expect(links).toEqual([
      [NOTES_LINK_TEXT, '../notes/', '_blank', 'noopener'],
      [RECORD_LINK_TEXT, '../record/', '_blank', 'noopener'],
      [LINKEDIN_LINK_TEXT, MAKER_LINKEDIN_URL, '_blank', 'noopener noreferrer'],
    ]);
    expect(list.find('li')).toHaveLength(3);
  });

  it('points the maker link at the maker’s own LinkedIn profile, not LinkedIn’s home page', () => {
    expect(MAKER_LINKEDIN_URL).toBe('https://www.linkedin.com/in/anoop-vijayan-580362128');
    const list = createLinks(doc, { notesHref: '../notes/', recordHref: '../record/' }) as unknown as FakeElement;
    const maker = list.find('a').find((a) => a.textContent === LINKEDIN_LINK_TEXT);
    expect(maker?.href).toBe('https://www.linkedin.com/in/anoop-vijayan-580362128');
  });
});

describe('the share control (R63)', () => {
  function make(device: ShareDevice, text = 'the text') {
    let asked = 0;
    const control = createShareControl(doc, {
      text: () => {
        asked++;
        return text;
      },
      device,
    });
    const el = control.element as unknown as FakeElement;
    return { control, el, button: el.find('button')[0], status: el.find('p')[0], box: el.find('textarea')[0], asked: () => asked };
  }

  it('is a Share my result button, a polite status and a hidden box', () => {
    const { button, status, box } = make({});
    expect(button.textContent).toBe('Share my result');
    expect(button.type).toBe('button');
    expect(status.attributes.get('role')).toBe('status');
    expect(box.hidden).toBe(true);
    expect(box.readOnly).toBe(true);
  });

  it('reads the text when pressed, not before, and says it was copied', async () => {
    const copied: string[] = [];
    const t = make({ clipboard: { writeText: async (x) => void copied.push(x) } }, 'Kept Ltd reached day 2');
    expect(t.asked()).toBe(0);
    await t.control.share();
    expect(t.asked()).toBe(1);
    expect(copied).toEqual(['Kept Ltd reached day 2']);
    expect(t.status.textContent).toBe(SHARE_MESSAGES.copied);
    expect(t.box.hidden).toBe(true);
  });

  it('shows the text in the box to copy by hand when nothing else works', async () => {
    const t = make({}, 'by hand');
    await t.control.share();
    expect(t.status.textContent).toBe(SHARE_MESSAGES.unavailable);
    expect(t.box.hidden).toBe(false);
    expect(t.box.value).toBe('by hand');
  });

  it('hides the box again once a later share works', async () => {
    let works = false;
    const t = make({ clipboard: { writeText: () => (works ? Promise.resolve() : Promise.reject(new Error('no'))) } });
    await t.control.share();
    expect(t.box.hidden).toBe(false);
    works = true;
    await t.control.share();
    expect(t.box.hidden).toBe(true);
    expect(t.status.textContent).toBe(SHARE_MESSAGES.copied);
  });
});

describe('share text sweep (hardener, seed 20261208)', () => {
  it('for 2000 runs the text is one line, carries the name once, the exact cash and the link last', () => {
    let a = 20261208;
    const r = () => {
      a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
      return a / 4294967296;
    };
    const outcomes = ['pass', 'warning', 'fine', 'termination', 'terminationDeferred'] as const;
    for (let n = 0; n < 2000; n++) {
      const cash = Math.round((r() * 2 - 1) * 10 ** Math.floor(r() * 11));
      const day = 1 + Math.floor(r() * 999);
      const name = r() < 0.3 ? '' : `Co ${n} <b>&</b>`;
      const report = r() < 0.5 ? null : { ...REPORT, review: { ...REVIEW, outcome: outcomes[Math.floor(r() * 5)], ratioBps: r() < 0.2 ? null : Math.floor(r() * 10000) } };
      const text = shareText(run({ day, cash, staff: Math.floor(r() * 9), name, report }));
      const pounds = (Math.abs(cash) / 100).toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      const ctx = `n=${n} ${text}`;
      expect(text, ctx).not.toMatch(/\n/);
      expect(text.endsWith(` Run your own: ${GAME_URL}`), ctx).toBe(true);
      expect(text, ctx).toContain(` reached day ${day} in Fintech founder with ${cash < 0 ? '−' : ''}£${pounds} in cash`);
      expect(text.startsWith(name === '' ? 'My payments company ' : `${name} `), ctx).toBe(true);
      if (name !== '') expect(text.split(name), ctx).toHaveLength(2);
      expect(text.includes('First sponsor bank review:'), ctx).toBe(report !== null);
    }
  });
});
