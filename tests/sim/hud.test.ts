import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { tick } from '../../src/sim/core.ts';
import { post } from '../../src/sim/ledger.ts';
import { createInitialState } from '../../src/sim/state.ts';
import { hudModel } from '../../src/ui/hud.ts';
import { STATIONS } from '../../src/ui/stations.ts';

const start = createInitialState(1, PARAMS);
const at = (ms: number) => tick(start, ms, PARAMS).state;

describe('HUD (R13, R17, R19)', () => {
  it('shows day and time, the cutoff and cash at the start', () => {
    expect(hudModel(start, PARAMS)).toEqual({
      time: 'Day 1 · 09:00',
      cutoff: '17:00 (in 8h 00m)',
      deadline: 'No evidence deadlines',
      cash: '£5,000.00',
      reserve: '£0.00',
      collateral: '£500.00 required · £0.00 held · £500.00 more taken from cash at the next settlement',
      ratio: 'No payments settled yet · 0 chargebacks / 0 settled · period 1, days 1–3',
      thresholds: 'Early warning 0.65% · excessive 0.90% · from 5 chargebacks: not applied yet (0 of 5)',
    });
  });

  it('counts down to the cutoff and rolls to the next day', () => {
    expect(hudModel(at(249), PARAMS).time).toBe('Day 1 · 09:00');
    expect(hudModel(at(250), PARAMS)).toMatchObject({ time: 'Day 1 · 09:01', cutoff: '17:00 (in 7h 59m)' });
    expect(hudModel(at(15_000), PARAMS)).toMatchObject({ time: 'Day 1 · 10:00', cutoff: '17:00 (in 7h 00m)' });
    expect(hudModel(at(119_999), PARAMS)).toMatchObject({ time: 'Day 1 · 16:59', cutoff: '17:00 (in 0h 01m)' });
    expect(hudModel(at(120_000), PARAMS)).toMatchObject({ time: 'Day 2 · 09:00', cutoff: '17:00 (in 8h 00m)' });
    expect(hudModel(at(5 * 120_000 + 237 * 250), PARAMS).time).toBe('Day 6 · 12:57');
  });

  it('derives cash from the ledger postings', () => {
    const { ledger } = post(start.ledger, {
      day: 1,
      minute: 600,
      memo: 'salary',
      lines: [
        { account: 'salaries', amount: 1250 },
        { account: 'cash', amount: -1250 },
      ],
    });
    expect(hudModel({ ...start, ledger }, PARAMS).cash).toBe('£4,987.50');
    const overdrawn = post(ledger, {
      day: 1,
      minute: 600,
      memo: 'fine',
      lines: [
        { account: 'fines', amount: 600_000 },
        { account: 'cash', amount: -600_000 },
      ],
    }).ledger;
    expect(hudModel({ ...start, ledger: overdrawn }, PARAMS).cash).toBe('−£1,012.50');
  });

  it('lists the four job stations and the ledger station (R58)', () => {
    expect(STATIONS.map((s) => s.id)).toEqual(['authorisation', 'disputes', 'settlement', 'applications', 'ledger']);
    expect(STATIONS[4]).toEqual({ id: 'ledger', name: 'Ledger', job: 'Every posting, by account and by payment.' });
  });
});
