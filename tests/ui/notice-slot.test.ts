// The notice slot's queue (R86): game-raised items wait one at a time, tutorial and hiring prompts
// first, then incidents, then sponsor bank reviews and collateral top-ups, then everything else,
// newest first within each kind, with a count of the others. Tested on exact orders and on both
// sides of each comparison.
import { describe, expect, it } from 'vitest';
import { NOTICE_KINDS, RAISED_ON_THEIR_OWN, feedMoreText, feedNoticeView, moreText, noticeOrder, type NoticeKind } from '../../src/ui/notice.ts';

const item = (kind: NoticeKind, seq: number) => ({ kind, seq, id: `${kind}-${seq}` });
const ids = (items: readonly { id: string }[]) => items.map((i) => i.id);

describe('noticeOrder (R86)', () => {
  it('ranks the kinds prompt, incident, bank, other', () => {
    expect(NOTICE_KINDS).toEqual(['prompt', 'incident', 'bank', 'other']);
  });

  it('puts kind first, whatever arrived when', () => {
    // The oldest prompt still comes before the newest of anything else.
    const items = [item('other', 9), item('bank', 8), item('incident', 7), item('prompt', 1)];
    expect(ids(noticeOrder(items))).toEqual(['prompt-1', 'incident-7', 'bank-8', 'other-9']);
    // And reversed input gives the same order.
    expect(ids(noticeOrder([...items].reverse()))).toEqual(['prompt-1', 'incident-7', 'bank-8', 'other-9']);
  });

  it('puts the newest first within a kind', () => {
    expect(ids(noticeOrder([item('other', 1), item('other', 3), item('other', 2)]))).toEqual(['other-3', 'other-2', 'other-1']);
    expect(ids(noticeOrder([item('incident', 5), item('prompt', 2), item('incident', 6), item('prompt', 4)]))).toEqual(['prompt-4', 'prompt-2', 'incident-6', 'incident-5']);
    // Adjacent sequence numbers either way round.
    expect(ids(noticeOrder([item('bank', 10), item('bank', 11)]))).toEqual(['bank-11', 'bank-10']);
    expect(ids(noticeOrder([item('bank', 11), item('bank', 10)]))).toEqual(['bank-11', 'bank-10']);
  });

  it('leaves the input as it was and handles none or one', () => {
    const items = [item('other', 1), item('prompt', 2)];
    noticeOrder(items);
    expect(ids(items)).toEqual(['other-1', 'prompt-2']);
    expect(noticeOrder([])).toEqual([]);
    expect(ids(noticeOrder([item('bank', 4)]))).toEqual(['bank-4']);
  });
});

describe('moreText (R86)', () => {
  it('counts the others waiting behind the one shown, and says nothing for none', () => {
    expect(moreText(0)).toBe('');
    expect(moreText(1)).toBe('1 more waiting');
    expect(moreText(2)).toBe('2 more waiting');
    expect(moreText(12)).toBe('12 more waiting');
    expect(moreText(1234)).toBe('1,234 more waiting');
  });
});

describe('the event feed in the notice slot (R57, R86)', () => {
  const entry = (key: string) => ({ key, title: `Title ${key}`, text: `Text ${key}.` });

  it('raises nothing while every entry has been seen, or there are none', () => {
    expect(feedNoticeView([], new Set())).toBeNull();
    expect(feedNoticeView([entry('a'), entry('b')], new Set(['a', 'b']))).toBeNull();
  });

  it('raises the newest unseen entry, with how many other new ones the feed holds', () => {
    // Newest first, as the feed lists them.
    expect(feedNoticeView([entry('c'), entry('b'), entry('a')], new Set(['a']))).toEqual({ heading: 'Title c', text: 'Text c. 1 more new entry is in the event feed.' });
    expect(feedNoticeView([entry('c'), entry('b'), entry('a')], new Set())).toEqual({ heading: 'Title c', text: 'Text c. 2 more new entries are in the event feed.' });
    expect(feedNoticeView([entry('c'), entry('b'), entry('a')], new Set(['a', 'b']))).toEqual({ heading: 'Title c', text: 'Text c.' });
  });

  it('skips a newer entry already seen for the newest one not seen', () => {
    expect(feedNoticeView([entry('c'), entry('b'), entry('a')], new Set(['c']))).toEqual({ heading: 'Title b', text: 'Text b. 1 more new entry is in the event feed.' });
  });

  it('leaves to their own notices the entries they raise: top-ups and fines (the bank), staff mistakes (incidents)', () => {
    // Raised once each in the slot, not again as a feed entry, so the count is of distinct items.
    expect([...RAISED_ON_THEIR_OWN].sort()).toEqual(['collateralToppedUp', 'fined', 'staffMistake']);
    const as = (key: string, kind: string) => ({ ...entry(key), kind });
    for (const kind of RAISED_ON_THEIR_OWN) {
      // A staff mistake's first cost is the one that raises its incident (key '<inc>:1').
      const key = kind === 'staffMistake' ? 'inc-1:1' : 't';
      expect(feedNoticeView([as(key, kind)], new Set()), kind).toBeNull();
      expect(feedNoticeView([as(key, kind), as('b', 'reserveHeld'), as('a', 'payroll')], new Set()), kind).toEqual({ heading: 'Title b', text: 'Text b. 1 more new entry is in the event feed.' });
    }
    for (const kind of ['collateralToppedUp', 'fined']) {
      expect(feedNoticeView([as('t', kind)], new Set()), kind).toBeNull();
      // Newest, but raised elsewhere: the next one is offered, and not counted.
      expect(feedNoticeView([as('t', kind), as('b', 'reserveHeld'), as('a', 'payroll')], new Set()), kind).toEqual({ heading: 'Title b', text: 'Text b. 1 more new entry is in the event feed.' });
    }
    // Every other kind is still raised and counted.
    for (const kind of ['chargebackArrived', 'reserveHeld', 'payoutsDelayed', 'founderLoan', 'payroll', 'refundMade']) {
      expect(feedNoticeView([as('t', kind)], new Set()), kind).toEqual({ heading: 'Title t', text: 'Text t.' });
      expect(feedNoticeView([as('t', kind), as('s', kind)], new Set()), kind).toEqual({ heading: 'Title t', text: 'Text t. 1 more new entry is in the event feed.' });
    }
  });

  it('raises a further cost joined to an open incident, which the incident notice does not raise again (R86)', () => {
    const mistake = (key: string) => ({ ...entry(key), kind: 'staffMistake' });
    // The incident's first cost is raised by the incident notice; a later one only by the feed's item.
    expect(feedNoticeView([mistake('inc-1:2'), mistake('inc-1:1')], new Set())).toEqual({ heading: 'Title inc-1:2', text: 'Text inc-1:2.' });
    expect(feedNoticeView([mistake('inc-1:2')], new Set())).toEqual({ heading: 'Title inc-1:2', text: 'Text inc-1:2.' });
    expect(feedNoticeView([mistake('inc-1:3'), mistake('inc-1:2')], new Set())).toEqual({ heading: 'Title inc-1:3', text: 'Text inc-1:3. 1 more new entry is in the event feed.' });
    // Once seen, it is not raised again.
    expect(feedNoticeView([mistake('inc-1:2')], new Set(['inc-1:2']))).toBeNull();
    // Only the exact first cost is left to the incident notice: ':11' and ':10' are further costs.
    expect(feedNoticeView([mistake('inc-2:11')], new Set())).toEqual({ heading: 'Title inc-2:11', text: 'Text inc-2:11.' });
    expect(feedNoticeView([mistake('inc-12:1')], new Set())).toBeNull();
    expect(feedNoticeView([mistake('inc-1:10'), mistake('inc-12:1')], new Set())).toEqual({ heading: 'Title inc-1:10', text: 'Text inc-1:10.' });
    // A first-cost key on another kind is still raised.
    expect(feedNoticeView([{ ...entry('inc-1:1'), kind: 'reserveHeld' }], new Set())).toEqual({ heading: 'Title inc-1:1', text: 'Text inc-1:1.' });
  });

  it('says how many more new entries wait, in words, and nothing for none', () => {
    expect(feedMoreText(0)).toBe('');
    expect(feedMoreText(1)).toBe('1 more new entry is in the event feed.');
    expect(feedMoreText(2)).toBe('2 more new entries are in the event feed.');
    expect(feedMoreText(1200)).toBe('1,200 more new entries are in the event feed.');
  });
});
