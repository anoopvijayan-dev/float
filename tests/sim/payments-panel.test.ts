// The authorisation queue panel's content (R22, R12, R13): every signal and what approving and
// declining stand to earn or cost, in words and UK formats. The DOM panel is driven in payments.e2e.ts.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { applyCommand } from '../../src/sim/core.ts';
import type { Payment } from '../../src/sim/payments.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { backlogText } from '../../src/ui/desk.ts';
import { authQueueModel, cardAgeText, countriesText, SHORTCUTS } from '../../src/ui/panels/auth.ts';

const P = PARAMS;

function queued(payments: Partial<Payment>[], satisfaction = 80): GameState {
  const base = createInitialState(1, P);
  const template = base.payments.scheduled[0];
  return {
    ...base,
    merchants: base.merchants.map((m) => ({ ...m, monthsTrading: 14, satisfaction })),
    payments: {
      scheduled: [],
      items: payments.map((over, i) => ({ ...template, id: `pay-${i + 1}`, merchantId: 'm1', status: 'pending', decision: null, capturePostingId: null, ...over })),
      nextSeq: 50,
    },
  };
}

const signals = {
  amount: 124_000,
  cardLast4: '0042',
  cardAgeDays: 3,
  cardCountry: 'GB',
  ipCountry: 'FR',
  threeDs: 'attempted' as const,
  velocity24h: 5,
  riskScore: 72,
};

describe('authorisation queue panel (R22)', () => {
  it('shows every signal and what each decision stands to earn or cost', () => {
    const state = queued([{ signals }]);
    const name = state.merchants[0].name;
    expect(authQueueModel(state, P)).toEqual([
      {
        paymentId: 'pay-1',
        held: false,
        title: `£1,240.00 at ${name}`,
        status: '',
        fields: [
          { label: 'Amount', value: '£1,240.00' },
          { label: 'Merchant', value: `${name} · Café, low risk` },
          { label: 'Merchant age', value: 'Trading for 14 months' },
          { label: 'Card', value: '•••• 0042' },
          { label: 'Card age', value: 'First seen 3 days ago' },
          { label: 'Card and IP country', value: 'Card GB, IP FR: different countries' },
          { label: '3-D Secure', value: 'Attempted, not completed' },
          { label: 'Card velocity', value: '5 payments on this card in 24 hours' },
          { label: 'Risk score', value: '72 of 99' },
        ],
        // 1.50% of £1,240 is £18.60; 0.90% is £11.16; the margin is £7.44.
        approve: 'Approve earns £7.44 margin. If it is fraud, a chargeback costs £1,260.00: the £1,240.00 plus a £20.00 fee.',
        decline: `Decline earns nothing. If it is genuine, it is a false decline: ${name} loses 5 satisfaction points (now 80 of 100).`,
      },
    ]);
  });

  it('says each signal in words, singular and plural', () => {
    expect(cardAgeText(0)).toBe('First seen today');
    expect(cardAgeText(1)).toBe('First seen 1 day ago');
    expect(cardAgeText(1200)).toBe('First seen 1,200 days ago');
    expect(countriesText('GB', 'GB')).toBe('Card GB, IP GB: same country');
    expect(countriesText('IE', 'GB')).toBe('Card IE, IP GB: different countries');
    const one = authQueueModel(queued([{ signals: { ...signals, velocity24h: 1, threeDs: 'authenticated' } }]), P)[0];
    expect(one.fields.find((f) => f.label === 'Card velocity')?.value).toBe('1 payment on this card in 24 hours');
    expect(one.fields.find((f) => f.label === '3-D Secure')?.value).toBe('Authenticated');
    const none = authQueueModel(queued([{ signals: { ...signals, threeDs: 'notAuthenticated' } }]), P)[0];
    expect(none.fields.find((f) => f.label === '3-D Secure')?.value).toBe('Not authenticated');
  });

  it('lists the queue oldest first, says when a payment is held, and leaves out decided ones', () => {
    const state = queued([{ signals }, { signals, status: 'held' }, { signals, status: 'captured' }, { signals, status: 'declined' }], 42);
    const rows = authQueueModel(state, P);
    expect(rows.map((r) => [r.paymentId, r.held])).toEqual([
      ['pay-1', false],
      ['pay-2', true],
    ]);
    expect(rows[1].status).toBe('Held for review: declined as abandoned at 17:00 unless you decide it first.');
    expect(rows[1].decline).toContain('(now 42 of 100)');
  });

  it('follows the merchant’s satisfaction after a false decline', () => {
    const state = queued([{ signals, truth: { fraudulent: false, disputed: false } }, { signals }]);
    const after = applyCommand(state, { id: 'c1', type: 'declinePayment', payload: { paymentId: 'pay-1' } }, P).state;
    expect(authQueueModel(after, P)[0].decline).toContain('(now 75 of 100)');
  });

  it('maps A, D and H to approve, decline and hold, and counts the backlog', () => {
    expect(SHORTCUTS).toEqual({ a: 'approvePayment', d: 'declinePayment', h: 'holdPayment' });
    expect(backlogText(0)).toBe('Nothing waiting.');
    expect(backlogText(1)).toBe('1 waiting.');
    expect(backlogText(12)).toBe('12 waiting.');
  });
});
