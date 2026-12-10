// Merchant onboarding (R42, R44; a non-core system, R81). Merchants apply to take payments. Each
// application shows the business type and its risk category, months trading, the website and stock
// check, the director check, and the expected monthly volume and average ticket. Behind it is a
// hidden truth: whether the applicant is sound. An unsound one, once taking payments, has its fraud,
// dispute and failure rates multiplied. The checks hint at the truth imperfectly, as a payment's
// signals do (R24): each shows its worrying value for sound and unsound applicants alike, only more
// often for the unsound.
//
// The player (or an underwriter, by the player's rules) approves an application with a reserve
// setting, or declines it. An approved merchant starts sending payments the next business day. An
// application nobody decides is withdrawn at the cutoff `openDays` after it arrived.
//
// Applications arrive at the open, the first on `firstApplicationDay` and one every `everyDays`
// after, while fewer than `maxMerchants` merchants are trading, starting or applying. So the work
// grows with the merchants taken on: each brings its payments, chargebacks and settlement lines.
//
// With onboarding switched off by build flag, merchants arrive pre-approved instead: each
// application is approved the moment it arrives, with its type's starting reserve, and nothing waits
// for a decision. Switching it off with applications pending pre-approves them the same way.
//
// Applications draw from their own seeded stream, so they never change the payments' draws (R20).

import { MERCHANT_TYPE_IDS, type CheckLikelihood, type MerchantTypeId, type Params, type ReserveSetting } from '../params/params.ts';
import { minuteOfDay } from './clock.ts';
import type { Holder } from './disputes.ts';
import { createMerchant, type Merchant, type MerchantProfile } from './merchants.ts';
import { mulDivHalfUp, type Pence } from './money.ts';
import { NAME_PREFIXES, NAME_SUFFIXES } from './names.ts';
import { chanceBps, createRng, nextBelow, nextIntBetween, type RngState } from './rng.ts';
import type { GameState } from './state.ts';

/** What the website and stock check found. */
export type WebsiteCheck = 'consistent' | 'concerns';

/** What the director check found. */
export type DirectorCheck = 'clear' | 'flagged';

/** What an application shows (R42): the signals the player and an underwriter's rules see. */
export interface ApplicationSignals {
  readonly monthsTrading: number;
  readonly websiteCheck: WebsiteCheck;
  readonly directorCheck: DirectorCheck;
  readonly expectedMonthlyVolumePence: Pence;
  readonly averageTicketPence: Pence;
}

/** Who decided an application: the player, a staff member, or nobody because onboarding is off. */
export type ApplicationDecider = Holder | 'preApproved';

export interface ApplicationDecision {
  readonly day: number;
  readonly minute: number;
  readonly by: ApplicationDecider;
  readonly action: 'approve' | 'decline';
  /** The reserve the merchant was approved with; null for a decline. */
  readonly reserve: ReserveSetting | null;
  /** The merchant made from it; null for a decline. */
  readonly merchantId: string | null;
}

export interface Application {
  readonly id: string;
  readonly name: string;
  readonly type: MerchantTypeId;
  readonly arrivedDay: number;
  /** Withdrawn at this business day's cutoff if nobody has decided it by then. */
  readonly expiresDay: number;
  readonly signals: ApplicationSignals;
  /** Hidden from the player: whether the applicant is sound. */
  readonly truth: { readonly sound: boolean };
  /** Hidden from the player: the rates drawn from its type, before an unsound applicant's multiple. */
  readonly profile: MerchantProfile;
  readonly status: 'pending' | 'approved' | 'declined' | 'withdrawn';
  readonly decision: ApplicationDecision | null;
}

export interface OnboardingState {
  readonly rng: RngState;
  /** False when the build switched onboarding off: applications are approved as they arrive. */
  readonly enabled: boolean;
  readonly applications: readonly Application[];
  /** The business day the next application arrives at the open. */
  readonly nextDay: number;
  readonly nextId: number;
}

export type OnboardingEvent =
  | { readonly type: 'applicationArrived'; readonly applicationId: string; readonly day: number }
  | { readonly type: 'applicationApproved'; readonly applicationId: string; readonly merchantId: string; readonly by: ApplicationDecider; readonly firstPaymentDay: number }
  | { readonly type: 'applicationDeclined'; readonly applicationId: string; readonly by: Holder }
  | { readonly type: 'applicationWithdrawn'; readonly applicationId: string; readonly day: number }
  /** Onboarding switched off: an underwriter, whose station has no queue now, moved to the authorisation queue. */
  | { readonly type: 'underwriterMoved'; readonly staffId: string; readonly role: 'paymentsAnalyst' };

const onboardingRng = (seed: number) => createRng((seed ^ 0x6a09e667) >>> 0);

export function createOnboarding(seed: number, enabled: boolean, params: Params): OnboardingState {
  return { rng: onboardingRng(seed), enabled, applications: [], nextDay: params.onboarding.firstApplicationDay, nextId: 1 };
}

/**
 * The game's onboarding. A game saved before onboarding existed has none: it is on, with nothing
 * applied yet, and the first application is due at the next open. Always the same for the same
 * game, so a game saved and continued plays as one never saved (P7).
 */
export function onboardingOf(state: GameState): OnboardingState {
  return state.onboarding ?? { rng: onboardingRng(state.seed), enabled: true, applications: [], nextDay: 1, nextId: 1 };
}

/** Applications waiting for a decision, oldest first. */
export function pendingApplications(state: GameState): Application[] {
  return onboardingOf(state).applications.filter((a) => a.status === 'pending');
}

export function findApplication(state: GameState, id: string): Application | undefined {
  return onboardingOf(state).applications.find((a) => a.id === id);
}

/** The rate times the unsound multiple, capped at 100%. */
function worsened(bps: number, params: Params): number {
  return Math.min(10_000, mulDivHalfUp(bps, params.onboarding.unsoundRateMultipleBps, 10_000));
}

/** The hidden profile the merchant takes payments with: an unsound applicant's fraud, dispute and failure rates multiplied. */
export function merchantProfileOf(application: Application, params: Params): MerchantProfile {
  const p = application.profile;
  if (application.truth.sound) return p;
  return { fraudBps: worsened(p.fraudBps, params), disputeBps: worsened(p.disputeBps, params), refundBps: p.refundBps, failureBps: worsened(p.failureBps, params) };
}

/** The type's expected monthly volume: payments a day times average ticket times business days a month. */
export function expectedMonthlyVolume(type: MerchantTypeId, params: Params): Pence {
  const t = params.merchants.types[type];
  return t.paymentsPerDay * t.averageTicketPence * params.onboarding.businessDaysPerMonth;
}

/** Merchants trading or about to start, and applications waiting: what `maxMerchants` counts. */
export function merchantsCounted(state: GameState): number {
  return state.merchants.filter((m) => m.status === 'active').length + pendingApplications(state).length;
}

function check(rng: RngState, sound: boolean, likelihood: CheckLikelihood): { value: boolean; rng: RngState } {
  return chanceBps(rng, sound ? likelihood.soundBps : likelihood.unsoundBps);
}

function hasFreeName(type: MerchantTypeId, taken: ReadonlySet<string>): boolean {
  return NAME_PREFIXES.some((prefix) => NAME_SUFFIXES[type].some((suffix) => !taken.has(`${prefix} ${suffix}`)));
}

/** Draws one application of a type with a free name, or null when every type's names are taken. */
function drawApplication(state: GameState, day: number, params: Params): { application: Application; rng: RngState } | null {
  const o = params.onboarding;
  const taken = new Set([...state.merchants.map((m) => m.name), ...pendingApplications(state).map((a) => a.name)]);
  // Only types with a name left can apply; weights decide among them.
  const types = MERCHANT_TYPE_IDS.filter((t) => o.typeWeights[t] > 0 && hasFreeName(t, taken));
  const total = types.reduce((sum, t) => sum + o.typeWeights[t], 0);
  if (total === 0) return null;
  let rng = onboardingOf(state).rng;
  const pick = nextBelow(rng, total);
  rng = pick.rng;
  let at = pick.value;
  const type = types.find((t) => (at -= o.typeWeights[t]) < 0) as MerchantTypeId;
  const unsound = chanceBps(rng, o.unsoundBps[type]);
  rng = unsound.rng;
  const sound = !unsound.value;
  const fresh = check(rng, sound, o.newBusiness);
  rng = fresh.rng;
  const months = params.merchants.monthsTrading;
  const range = fresh.value ? { min: months.min, max: o.newBusinessMonths - 1 } : { min: o.newBusinessMonths, max: months.max };
  const monthsTrading = nextIntBetween(rng, range.min, range.max);
  rng = monthsTrading.rng;
  const website = check(rng, sound, o.websiteConcerns);
  rng = website.rng;
  const director = check(rng, sound, o.directorFlagged);
  rng = director.rng;
  // The name and the hidden rates are drawn as a starting merchant's are.
  const made = createMerchant(rng, params.merchants, { id: 'applicant', type, firstPaymentDay: day + 1, takenNames: taken, reserve: params.reserves.starting[type] });
  rng = made.rng;
  const t = params.merchants.types[type];
  const application: Application = {
    id: `app-${onboardingOf(state).nextId}`,
    name: made.merchant.name,
    type,
    arrivedDay: day,
    expiresDay: day + o.openDays,
    signals: {
      monthsTrading: monthsTrading.value,
      websiteCheck: website.value ? 'concerns' : 'consistent',
      directorCheck: director.value ? 'flagged' : 'clear',
      expectedMonthlyVolumePence: expectedMonthlyVolume(type, params),
      averageTicketPence: t.averageTicketPence,
    },
    truth: { sound },
    profile: made.merchant.profile,
    status: 'pending',
    decision: null,
  };
  return { application, rng };
}

function withApplication(state: GameState, application: Application): GameState {
  const o = onboardingOf(state);
  return { ...state, onboarding: { ...o, applications: o.applications.map((a) => (a.id === application.id ? application : a)) } };
}

/** Why the application cannot be decided now, or null when it can. */
export function applicationError(state: GameState, applicationId: unknown): string | null {
  if (typeof applicationId !== 'string') return 'application id must be text';
  const application = findApplication(state, applicationId);
  if (application === undefined) return `no application ${applicationId.slice(0, 32)}`;
  if (application.status !== 'pending') return `application ${application.id} is already ${application.status}`;
  return null;
}

/**
 * Approves the application with `reserve`: the merchant joins, sending payments from the next
 * business day, with the reserve held from its first payout. Check `applicationError` first.
 */
export function approveApplication(
  state: GameState,
  applicationId: string,
  reserve: ReserveSetting,
  by: ApplicationDecider,
  params: Params,
): { state: GameState; events: OnboardingEvent[] } {
  const error = applicationError(state, applicationId);
  if (error !== null) throw new RangeError(error);
  const application = findApplication(state, applicationId) as Application;
  const day = state.clock.day;
  const merchant: Merchant = {
    id: `m${state.merchants.length + 1}`,
    name: application.name,
    type: application.type,
    monthsTrading: application.signals.monthsTrading,
    firstPaymentDay: day + 1,
    satisfaction: params.merchants.satisfactionStart,
    status: 'active',
    leftDay: null,
    failedDay: null,
    reserve,
    profile: merchantProfileOf(application, params),
  };
  const decision: ApplicationDecision = { day, minute: minuteOfDay(state.clock, params.clock), by, action: 'approve', reserve, merchantId: merchant.id };
  const next = withApplication({ ...state, merchants: [...state.merchants, merchant] }, { ...application, status: 'approved', decision });
  return { state: next, events: [{ type: 'applicationApproved', applicationId, merchantId: merchant.id, by, firstPaymentDay: merchant.firstPaymentDay }] };
}

/** Declines the application: no merchant is made. Check `applicationError` first. */
export function declineApplication(state: GameState, applicationId: string, by: Holder, params: Params): { state: GameState; events: OnboardingEvent[] } {
  const error = applicationError(state, applicationId);
  if (error !== null) throw new RangeError(error);
  const application = findApplication(state, applicationId) as Application;
  const decision: ApplicationDecision = { day: state.clock.day, minute: minuteOfDay(state.clock, params.clock), by, action: 'decline', reserve: null, merchantId: null };
  return { state: withApplication(state, { ...application, status: 'declined', decision }), events: [{ type: 'applicationDeclined', applicationId, by }] };
}

/** Pre-approves an application with its type's starting reserve, as when onboarding is off. */
function preApprove(state: GameState, application: Application, params: Params): { state: GameState; events: OnboardingEvent[] } {
  return approveApplication(state, application.id, params.reserves.starting[application.type], 'preApproved', params);
}

/**
 * At the open of business day `day`: an application arrives when one is due and there is room for
 * another merchant. With onboarding off it is approved at once.
 */
export function startOnboardingDay(state: GameState, day: number, params: Params): { state: GameState; events: OnboardingEvent[] } {
  const o = onboardingOf(state);
  if (day < o.nextDay) return { state, events: [] };
  const nextDay = day + params.onboarding.everyDays;
  if (merchantsCounted(state) >= params.onboarding.maxMerchants) return { state: { ...state, onboarding: { ...o, nextDay } }, events: [] };
  const drawn = drawApplication(state, day, params);
  if (drawn === null) return { state: { ...state, onboarding: { ...o, nextDay } }, events: [] };
  const arrived: GameState = {
    ...state,
    onboarding: { ...o, rng: drawn.rng, nextDay, nextId: o.nextId + 1, applications: [...o.applications, drawn.application] },
  };
  const events: OnboardingEvent[] = [{ type: 'applicationArrived', applicationId: drawn.application.id, day }];
  if (o.enabled) return { state: arrived, events };
  const approved = preApprove(arrived, drawn.application, params);
  return { state: approved.state, events: [...events, ...approved.events] };
}

/** At the cutoff of business day `day`: every application still pending whose last day it was is withdrawn. */
export function endOnboardingDay(state: GameState, day: number): { state: GameState; events: OnboardingEvent[] } {
  const events: OnboardingEvent[] = [];
  const o = onboardingOf(state);
  const applications = o.applications.map((a) => {
    if (a.status !== 'pending' || a.expiresDay > day) return a;
    events.push({ type: 'applicationWithdrawn', applicationId: a.id, day });
    return { ...a, status: 'withdrawn' as const };
  });
  if (events.length === 0) return { state, events };
  return { state: { ...state, onboarding: { ...o, applications } }, events };
}

/**
 * Switches onboarding on or off, as the build's flag says (R81). Switched off, every pending
 * application is pre-approved at once, so nothing waits for a panel the build does not show, and an
 * underwriter moves to the authorisation queue (as an incident's move would, their rules for
 * applications dropped), so nobody stays on payroll with no queue to work. That holds for a save
 * that was already off too: whatever put an underwriter in it, the build with onboarding off has no
 * queue for them.
 */
export function setOnboardingEnabled(state: GameState, enabled: boolean, params: Params): { state: GameState; events: OnboardingEvent[] } {
  const o = onboardingOf(state);
  const underwriters = state.staff.members.some((m) => m.role === 'underwriter');
  if (o.enabled === enabled && (enabled || !underwriters)) return { state, events: [] };
  let next: GameState = o.enabled === enabled ? state : { ...state, onboarding: { ...o, enabled } };
  const events: OnboardingEvent[] = [];
  if (!enabled) {
    for (const application of pendingApplications(next)) {
      const approved = preApprove(next, application, params);
      next = approved.state;
      events.push(...approved.events);
    }
    const idle = new Set(next.staff.members.filter((m) => m.role === 'underwriter').map((m) => m.id));
    if (idle.size > 0) {
      const members = next.staff.members.map((m) => (idle.has(m.id) ? { ...m, role: 'paymentsAnalyst' as const } : m));
      next = {
        ...next,
        staff: { ...next.staff, members },
        work: { ...next.work, rules: next.work.rules.filter((r) => !idle.has(r.staffId)) },
        incidents: { ...next.incidents, benched: next.incidents.benched.filter((b) => !idle.has(b)) },
      };
      for (const staffId of idle) events.push({ type: 'underwriterMoved', staffId, role: 'paymentsAnalyst' });
    }
  }
  return { state: next, events };
}

/** Every way the onboarding parameters break onboarding; empty when they are sound. */
export function onboardingParamsErrors(params: Params): string[] {
  const o = params.onboarding;
  const errors: string[] = [];
  const whole = (n: number, from: number) => Number.isSafeInteger(n) && n >= from;
  const bps = (n: number) => whole(n, 0) && n <= 10_000;
  // Like a payment's signals, no check may be certain either way (R24).
  const uncertain = (l: CheckLikelihood) => l.soundBps > 0 && l.soundBps < 10_000 && l.unsoundBps > 0 && l.unsoundBps < 10_000 && bps(l.soundBps) && bps(l.unsoundBps);
  if (!whole(o.firstApplicationDay, 1)) errors.push('firstApplicationDay must be a whole business day from 1');
  if (!whole(o.everyDays, 1)) errors.push('everyDays must be whole business days from 1');
  if (!whole(o.openDays, 0)) errors.push('openDays must be whole business days, 0 or more');
  if (!whole(o.maxMerchants, 1)) errors.push('maxMerchants must be a whole number from 1');
  if (!MERCHANT_TYPE_IDS.every((t) => whole(o.typeWeights[t], 0)) || MERCHANT_TYPE_IDS.every((t) => o.typeWeights[t] === 0)) errors.push('typeWeights must be whole numbers, not all 0');
  if (!MERCHANT_TYPE_IDS.every((t) => o.unsoundBps[t] > 0 && o.unsoundBps[t] < 10_000 && bps(o.unsoundBps[t]))) errors.push('unsoundBps must be above 0 and below 10000 for every type');
  if (!whole(o.unsoundRateMultipleBps, 10_000)) errors.push('unsoundRateMultipleBps must be at least 10000 (an unsound merchant is never safer)');
  const months = params.merchants.monthsTrading;
  if (!whole(o.newBusinessMonths, months.min + 1) || o.newBusinessMonths > months.max) errors.push('newBusinessMonths must fall inside the months-trading range, above its least');
  for (const key of ['newBusiness', 'websiteConcerns', 'directorFlagged'] as const) if (!uncertain(o[key])) errors.push(`${key} must be above 0 and below 10000 for sound and unsound applicants`);
  if (!whole(o.businessDaysPerMonth, 1)) errors.push('businessDaysPerMonth must be whole business days from 1');
  if (!whole(o.onePersonItemsPerDay, 1)) errors.push('onePersonItemsPerDay must be a whole number from 1');
  return errors;
}
