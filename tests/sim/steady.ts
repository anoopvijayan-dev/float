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
