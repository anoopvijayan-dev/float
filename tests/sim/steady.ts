// Params under which no merchant ever fails or leaves (R32, R43 turned off), for the sweeps whose
// independent books model a fixed set of trading merchants. Failure and churn, and how they meet
// settlement, reserves and recovery, are swept with them on in merchants.sweep.test.ts.
import type { MerchantTypeId, MerchantTypeParams, Params } from '../../src/params/params.ts';

export function steady(params: Params): Params {
  const types = Object.fromEntries(Object.entries(params.merchants.types).map(([k, t]) => [k, { ...t, failureBps: { minBps: 0, maxBps: 0 } }])) as {
    [T in MerchantTypeId]: MerchantTypeParams;
  };
  return { ...params, merchants: { ...params.merchants, leaveBelowSatisfaction: 0, types } };
}

/**
 * Params under which the sponsor bank holds no collateral, fines nothing and never terminates
 * (R37, R39 turned off), for the tests and sweeps whose books predate it and model cash without
 * collateral. The run still ends when cash goes below zero (R40), so their loops stop there. The
 * sponsor bank is tested with its defaults in bank*.test.ts.
 */
export function withoutBank(params: Params): Params {
  return {
    ...params,
    bank: {
      ...params.bank,
      collateralMinPence: 0,
      collateralBps: { standard: 0, earlyWarning: 0, excessive: 0 },
      finePence: 0,
      terminateAfterExcessive: Number.MAX_SAFE_INTEGER,
    },
  };
}
