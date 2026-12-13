// The disputes panel (R27, R28, R30). Each chargeback waiting for a response shows its reason
// category, the original payment, who approved it, what was debited and the evidence deadline. The
// player accepts it, or fights it with evidence chosen from what the merchant can supply, and sees the
// win chance the chosen evidence gives before fighting. Fights waiting for a result, and every
// outcome (won, lost, accepted, or lost by default with who held it), are listed in words (R12).
// Every lost chargeback shows how it was recovered: from the merchant's unsettled funds, its
// reserve and your cash (R31). Refunds the merchants made are listed with how a refund differs from
// a chargeback (R26).
//
// When the issuer contests a won fight, its pre-arbitration case (R29) shows in its own list with
// its response deadline and what is at stake: accepting it costs the amount again, with no fee; a
// final fight lost, or no answer by the deadline, costs the amount and the larger fee. The player
// accepts it or fights it once more, and the outcome is final.

import { type EvidenceKind, type Params } from '../../params/params.ts';
import type { Command, CommandPayloads } from '../../sim/core.ts';
import { disputesQueue, EVIDENCE_LABELS, inSentence, REASON_LABELS, winChanceBps, type Chargeback, type Holder } from '../../sim/disputes.ts';
import { findMerchant } from '../../sim/payments.ts';
import { prearbOf, prearbQueue, prearbWinBps, type PrearbCase, type PrearbOutcome } from '../../sim/prearb.ts';
import { REFUND_VS_CHARGEBACK_TEXT } from '../../sim/refunds.ts';
import type { GameState } from '../../sim/state.ts';
import { formatGameTime, formatMoney, formatPercent } from '../format.ts';

/** How many fights and outcomes the panel lists, newest first. */
export const DISPUTE_HISTORY_SHOWN = 5;

const count = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

/** Who held or decided something, as the panels name them: you, or a staff member by name and role. */
export function holderText(holder: Holder, state: Pick<GameState, 'staff'>, params?: Params): string {
  if (holder === 'player') return 'you';
  const member = state.staff.members.find((m) => m.id === holder) ?? state.staff.former?.find((m) => m.id === holder);
  if (member === undefined) return holder;
  return params === undefined ? member.name : `${member.name} (${params.staff.roles[member.role].name.toLowerCase()})`;
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export interface DisputeEvidence {
  readonly kind: EvidenceKind;
  readonly label: string;
  /** What this piece adds to the win chance against this chargeback's reason. */
  readonly answers: string;
}

export interface DisputeRow {
  readonly chargebackId: string;
  readonly title: string;
  readonly fields: readonly { readonly label: string; readonly value: string }[];
  readonly evidence: readonly DisputeEvidence[];
  /** Said when the merchant can supply nothing: the chargeback can only be accepted. */
  readonly noEvidence: string;
}

export interface RefundsModel {
  /** How a refund differs from a chargeback (R26). */
  readonly explanation: string;
  /** The latest refunds, newest first. */
  readonly items: readonly string[];
}

export interface PrearbRow {
  readonly caseId: string;
  readonly chargebackId: string;
  readonly title: string;
  readonly fields: readonly { readonly label: string; readonly value: string }[];
  readonly evidence: readonly DisputeEvidence[];
  /** Said when the merchant can supply nothing: the case can only be accepted. */
  readonly noEvidence: string;
}

export interface DisputesModel {
  readonly open: readonly DisputeRow[];
  readonly fighting: readonly string[];
  readonly resolved: readonly string[];
  /** Pre-arbitration cases waiting for a response (R29). */
  readonly prearb: readonly PrearbRow[];
  /** Pre-arbitration fights waiting for their final result, and final outcomes, newest first. */
  readonly prearbFighting: readonly string[];
  readonly prearbResolved: readonly string[];
}

/** "Win chance 65.00% with the evidence chosen." */
export function winChanceText(chargeback: Pick<Chargeback, 'reason'>, evidence: readonly EvidenceKind[], params: Params): string {
  if (evidence.length === 0) return `Choose evidence to fight. With none, a fight would win ${formatPercent(winChanceBps(chargeback.reason, [], params.disputes))} of the time.`;
  return `Win chance ${formatPercent(winChanceBps(chargeback.reason, evidence, params.disputes))} with the evidence chosen.`;
}

export function deadlineText(chargeback: Chargeback, day: number, params: Params): string {
  const at = formatGameTime(chargeback.deadlineDay, params.clock.cutoffMinute);
  const left = chargeback.deadlineDay - day;
  const when = left === 0 ? 'today' : `in ${count(left, 'business day')}`;
  return `${at} (${when}). Unanswered by then, it is lost by default.`;
}

export function disputeRow(state: GameState, chargeback: Chargeback, params: Params): DisputeRow {
  const merchant = findMerchant(state, chargeback.merchantId);
  const payment = state.payments.items.find((p) => p.id === chargeback.paymentId);
  const card = payment === undefined ? '' : `, card •••• ${payment.signals.cardLast4}`;
  const approved = chargeback.approvedBy;
  return {
    chargebackId: chargeback.id,
    title: `${formatMoney(chargeback.amount)} at ${merchant.name}: ${REASON_LABELS[chargeback.reason]}`,
    fields: [
      { label: 'Reason', value: REASON_LABELS[chargeback.reason] },
      { label: 'Original payment', value: `${chargeback.paymentId}: ${formatMoney(chargeback.amount)} at ${merchant.name}${card}, approved ${formatGameTime(approved.day, approved.minute)}` },
      { label: 'Approved by', value: capitalise(holderText(approved.by, state)) },
      {
        label: 'Debited',
        value:
          `${formatMoney(chargeback.amount + chargeback.fee)} from cash on ${formatGameTime(chargeback.arrivedDay, params.clock.openMinute)}: the ${formatMoney(chargeback.amount)} disputed and a ${formatMoney(chargeback.fee)} fee. A win returns the amount, not the fee. ` +
          `If it is lost, both are recovered from ${merchant.name}’s unsettled funds first, then its reserve, and only the rest from your cash.`,
      },
      { label: 'Evidence deadline', value: deadlineText(chargeback, state.clock.day, params) },
      { label: 'Held by', value: capitalise(holderText(chargeback.heldBy, state)) },
    ],
    evidence: chargeback.available.map((kind) => ({
      kind,
      label: EVIDENCE_LABELS[kind],
      answers: `+${formatPercent(params.disputes.answerBps[chargeback.reason][kind])} win chance against ${inSentence(REASON_LABELS[chargeback.reason])}`,
    })),
    noEvidence: chargeback.available.length === 0 ? `${merchant.name} can supply no evidence for this one, so it can only be accepted.` : '',
  };
}

/** "£23.00 lost: £20.00 recovered from Shop’s unsettled funds, £3.00 from its reserve, £0.00 from your cash." (R31) */
export function recoveryText(c: Chargeback, merchant: string): string {
  const r = c.recovery;
  if (r === null) return `${formatMoney(c.amount + c.fee)} lost.`;
  return `${formatMoney(r.total)} lost: ${formatMoney(r.fromUnsettled)} recovered from ${merchant}’s unsettled funds, ${formatMoney(r.fromReserve)} from its reserve, ${formatMoney(r.fromCash)} from your cash.`;
}

function outcomeText(state: GameState, c: Chargeback): string {
  const merchant = findMerchant(state, c.merchantId).name;
  const head = `${c.id}, ${formatMoney(c.amount)} at ${merchant} (${REASON_LABELS[c.reason]})`;
  const o = c.outcome;
  if (o === null) return head;
  const at = formatGameTime(o.day, o.minute);
  switch (o.result) {
    case 'won':
      return `${head}: won on ${at}. ${formatMoney(c.amount)} returned; the ${formatMoney(c.fee)} fee is not.`;
    case 'lost':
      return `${head}: fight lost on ${at}. ${recoveryText(c, merchant)}`;
    case 'accepted':
      return `${head}: accepted by ${holderText(o.heldBy, state)} on ${at}. ${recoveryText(c, merchant)}`;
    case 'lostByDefault':
      return `${head}: ${o.text}, held by ${holderText(o.heldBy, state)}, at ${at}. ${recoveryText(c, merchant)}`;
  }
}

/** "Win chance 39.00% with the evidence chosen." for a final fight on a case. */
export function prearbWinChanceText(chargeback: Pick<Chargeback, 'reason'>, evidence: readonly EvidenceKind[], params: Params): string {
  if (evidence.length === 0) return `Choose evidence to fight once more. With none, a final fight would win ${formatPercent(prearbWinBps(chargeback.reason, [], params))} of the time.`;
  return `Win chance ${formatPercent(prearbWinBps(chargeback.reason, evidence, params))} with the evidence chosen. This outcome is final.`;
}

export function prearbRow(state: GameState, chargeback: Chargeback, params: Params): PrearbRow {
  const merchant = findMerchant(state, chargeback.merchantId);
  const pa = chargeback.prearb as PrearbCase;
  const won = chargeback.outcome;
  const at = formatGameTime(pa.deadlineDay, params.clock.cutoffMinute);
  const left = pa.deadlineDay - state.clock.day;
  const share = params.prearb.winShareBps;
  return {
    caseId: pa.id,
    chargebackId: chargeback.id,
    title: `${formatMoney(pa.amount)} at ${merchant.name}: ${REASON_LABELS[chargeback.reason]}`,
    fields: [
      { label: 'Reason', value: REASON_LABELS[chargeback.reason] },
      { label: 'Chargeback', value: `${chargeback.id} on ${chargeback.paymentId}, won${won === null ? '' : ` on ${formatGameTime(won.day, won.minute)}`}; the issuer has contested it again` },
      {
        label: 'At stake',
        value:
          `Accept: ${formatMoney(pa.amount)} leaves your cash again, with no fee. Fight once more and lose: ${formatMoney(pa.amount)} and a ${formatMoney(pa.fee)} pre-arbitration fee. ` +
          `A final win costs nothing more. Whatever is lost is recovered from ${merchant.name}’s unsettled funds first, then its reserve, and only the rest from your cash.`,
      },
      { label: 'Response deadline', value: `${at} (${left === 0 ? 'today' : `in ${count(left, 'business day')}`}). Unanswered by then, it is lost by default, fee and all.` },
      { label: 'Held by', value: capitalise(holderText(pa.heldBy, state)) },
    ],
    evidence: chargeback.available.map((kind) => ({
      kind,
      label: EVIDENCE_LABELS[kind],
      answers: `+${formatPercent(Math.floor((params.disputes.answerBps[chargeback.reason][kind] * share) / 10_000))} win chance against ${inSentence(REASON_LABELS[chargeback.reason])}`,
    })),
    noEvidence: chargeback.available.length === 0 ? `${merchant.name} can supply no evidence for this one, so it can only be accepted.` : '',
  };
}

/** "won", "lost", "accepted", "lost by default" or "withdrawn": a case's final result in a few words. */
export function prearbResultWords(o: PrearbOutcome): string {
  return o.result === 'lostByDefault' ? 'lost by default' : o.result;
}

/** A case's final outcome in a sentence, with what it cost. */
export function prearbOutcomeText(c: Chargeback, o: PrearbOutcome, state: GameState): string {
  const at = formatGameTime(o.day, o.minute);
  switch (o.result) {
    case 'won':
      return `Final fight won on ${at}: the first win stands and nothing more is paid.`;
    case 'withdrawn':
      return `Withdrawn on ${at}: pre-arbitration is switched off in this build, so the first win stands.`;
    case 'accepted':
      return `Accepted by ${holderText(o.heldBy, state)} on ${at}: ${formatMoney(o.charged)} left your cash again, with no fee. ${recoveryText(c, findMerchant(state, c.merchantId).name)}`;
    case 'lost':
      return `Final fight lost on ${at}: ${formatMoney(o.charged)} left your cash, the amount and the pre-arbitration fee. ${recoveryText(c, findMerchant(state, c.merchantId).name)}`;
    case 'lostByDefault':
      return `${capitalise(o.text)}, held by ${holderText(o.heldBy, state)}, at ${at}: ${formatMoney(o.charged)} left your cash, the amount and the pre-arbitration fee. ${recoveryText(c, findMerchant(state, c.merchantId).name)}`;
  }
}

export function disputesModel(state: GameState, params: Params): DisputesModel {
  const items = state.disputes.items;
  const fighting = items
    .filter((c) => c.status === 'fighting')
    .slice(-DISPUTE_HISTORY_SHOWN)
    .reverse()
    .map((c) => {
      const r = c.response;
      if (r === null || r.resolveDay === null) return c.id;
      const evidence = r.evidence.map((k) => inSentence(EVIDENCE_LABELS[k])).join(', ');
      return `${c.id}, ${formatMoney(c.amount)} (${REASON_LABELS[c.reason]}): fought with ${evidence}; win chance ${formatPercent(r.winBps)}; result on ${formatGameTime(r.resolveDay, params.clock.openMinute)}.`;
    });
  const resolved = items
    .filter((c) => c.outcome !== null)
    .slice(-DISPUTE_HISTORY_SHOWN)
    .reverse()
    .map((c) => outcomeText(state, c));
  const cases = items.filter((c) => c.prearb !== undefined);
  const prearbFighting = cases
    .filter((c) => c.prearb?.status === 'fighting')
    .slice(-DISPUTE_HISTORY_SHOWN)
    .reverse()
    .map((c) => {
      const pa = c.prearb as PrearbCase;
      const r = pa.response;
      if (r === null || r.resolveDay === null) return pa.id;
      const evidence = r.evidence.length === 0 ? 'no evidence' : r.evidence.map((k) => inSentence(EVIDENCE_LABELS[k])).join(', ');
      return `${pa.id} on ${c.id}, ${formatMoney(pa.amount)} (${REASON_LABELS[c.reason]}): fought once more with ${evidence}; win chance ${formatPercent(r.winBps)}; final result on ${formatGameTime(r.resolveDay, params.clock.openMinute)}.`;
    });
  const prearbResolved = cases
    .filter((c) => c.prearb?.outcome != null)
    .slice(-DISPUTE_HISTORY_SHOWN)
    .reverse()
    .map((c) => {
      const pa = c.prearb as PrearbCase;
      return `${pa.id} on ${c.id}, ${formatMoney(pa.amount)} at ${findMerchant(state, c.merchantId).name} (${REASON_LABELS[c.reason]}): ${prearbOutcomeText(c, pa.outcome as PrearbOutcome, state)}`;
    });
  return { open: disputesQueue(state).map((c) => disputeRow(state, c, params)), fighting, resolved, prearb: prearbQueue(state).map((c) => prearbRow(state, c, params)), prearbFighting, prearbResolved };
}

/** The refunds the merchants made, newest first, with how a refund differs from a chargeback (R26). */
export function refundsModel(state: GameState): RefundsModel {
  const items = state.refunds.items
    .slice(-DISPUTE_HISTORY_SHOWN)
    .reverse()
    .map((r) => {
      const merchant = findMerchant(state, r.merchantId).name;
      const back = r.batchId === null ? 'it goes back to the cardholder in the next settlement batch' : `it went back to the cardholder in ${r.batchId}`;
      return `${r.id}: ${formatMoney(r.amount)} of ${r.paymentId} refunded by ${merchant} on ${formatGameTime(r.day, r.minute)}; ${back}. No chargeback fee, and not counted in the chargeback ratio.`;
    });
  return { explanation: REFUND_VS_CHARGEBACK_TEXT, items };
}

/** Whether the panel may differ from the one drawn from `drawn`. */
export function disputesInputsChanged(drawn: Pick<GameState, 'disputes' | 'merchants' | 'clock' | 'refunds' | 'prearb'> | null, state: GameState): boolean {
  return drawn === null || drawn.disputes !== state.disputes || drawn.prearb !== state.prearb || drawn.refunds !== state.refunds || drawn.merchants !== state.merchants || drawn.clock.day !== state.clock.day;
}

type ResponseType = 'acceptChargeback' | 'fightChargeback' | 'acceptPrearb' | 'fightPrearb';

export interface DisputesPanelOptions {
  readonly command: <T extends ResponseType>(type: T, payload: CommandPayloads[T]) => Command;
  readonly dispatch: (command: Command) => void;
}

export interface DisputesPanel {
  readonly element: HTMLElement;
  readonly open: boolean;
  setOpen(open: boolean): void;
  update(state: GameState): void;
}

function list(doc: Document, items: readonly string[], empty: string): HTMLElement {
  if (items.length === 0) {
    const p = doc.createElement('p');
    p.textContent = empty;
    return p;
  }
  const ul = doc.createElement('ul');
  for (const text of items) {
    const li = doc.createElement('li');
    li.textContent = text;
    ul.append(li);
  }
  return ul;
}

function section(doc: Document, title: string): { element: HTMLElement; body: HTMLElement } {
  const element = doc.createElement('section');
  element.setAttribute('aria-label', title);
  const h = doc.createElement('h3');
  h.textContent = title;
  const body = doc.createElement('div');
  element.append(h, body);
  return { element, body };
}

export function createDisputesPanel(doc: Document, params: Params, options: DisputesPanelOptions): DisputesPanel {
  const element = doc.createElement('section');
  element.className = 'panel disputes';
  element.id = 'panel-disputes';
  element.setAttribute('aria-label', 'Disputes');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.textContent = 'Disputes';
  const hint = doc.createElement('p');
  hint.className = 'hint';
  hint.textContent =
    'A chargeback’s amount and fee leave your cash the moment it arrives. Accept it, or fight it with evidence before its deadline. A lost one is recovered from the merchant’s unsettled funds, then its reserve, and only then your cash.';
  const queue = section(doc, 'Chargebacks to answer');
  const fighting = section(doc, 'Fights waiting for a result');
  const resolved = section(doc, 'Outcomes');
  // Pre-arbitration shows only in a build that has it, or in a game that already has cases (R81).
  const cases = section(doc, 'Pre-arbitration cases to answer');
  const caseNote = doc.createElement('p');
  caseNote.className = 'hint';
  caseNote.textContent = 'The issuer has contested a chargeback you won. Accept it, or fight it once more; this outcome is final.';
  const caseList = doc.createElement('div');
  cases.body.append(caseNote, caseList);
  const caseFights = section(doc, 'Pre-arbitration fights waiting for a final result');
  const caseOutcomes = section(doc, 'Pre-arbitration outcomes');
  const refunds = section(doc, 'Refunds');
  const refundsNote = doc.createElement('p');
  refundsNote.className = 'hint';
  const refundsList = doc.createElement('div');
  refunds.body.append(refundsNote, refundsList);
  element.append(heading, hint, queue.element, cases.element, fighting.element, caseFights.element, resolved.element, caseOutcomes.element, refunds.element);

  // A response makes its command once, when first pressed, so a double press carries one id (R21).
  const commands = new Map<string, Command>();
  const send = <T extends ResponseType>(key: string, type: T, payload: CommandPayloads[T]) => {
    let command = commands.get(key);
    if (command === undefined) {
      command = options.command(type, payload);
      commands.set(key, command);
    }
    options.dispatch(command);
  };
  // The evidence ticked for each chargeback survives a redraw.
  const chosen = new Map<string, Set<EvidenceKind>>();

  // A chargeback, or a pre-arbitration case (keyed by its case id), drawn the same way with its own commands.
  const draw = (row: DisputeRow | PrearbRow, chargeback: Chargeback) => {
    const isCase = 'caseId' in row;
    const key = isCase ? row.caseId : row.chargebackId;
    const article = doc.createElement('article');
    article.className = isCase ? 'chargeback prearb' : 'chargeback';
    article.setAttribute('aria-label', `${isCase ? 'Pre-arbitration case' : 'Chargeback'} of ${row.title}`);
    const title = doc.createElement('h4');
    title.textContent = row.title;
    const fields = doc.createElement('dl');
    for (const field of row.fields) {
      const dt = doc.createElement('dt');
      dt.textContent = field.label;
      const dd = doc.createElement('dd');
      dd.textContent = field.value;
      fields.append(dt, dd);
    }
    const picked = chosen.get(key) ?? new Set<EvidenceKind>();
    chosen.set(key, picked);
    const ordered = () => row.evidence.map((e) => e.kind).filter((k) => picked.has(k));
    const chance = doc.createElement('p');
    chance.className = 'outlook';
    chance.setAttribute('aria-live', 'polite');
    const actions = doc.createElement('div');
    actions.className = 'actions';
    const fight = doc.createElement('button');
    fight.type = 'button';
    fight.className = 'primary';
    fight.textContent = isCase ? 'Fight once more with chosen evidence' : 'Fight with chosen evidence';
    const accept = doc.createElement('button');
    accept.type = 'button';
    accept.textContent = 'Accept';
    const refresh = () => {
      chance.textContent = row.evidence.length === 0 ? row.noEvidence : (isCase ? prearbWinChanceText : winChanceText)(chargeback, ordered(), params);
      fight.disabled = picked.size === 0;
    };
    const parts: HTMLElement[] = [title, fields];
    if (row.evidence.length > 0) {
      const set = doc.createElement('fieldset');
      const legend = doc.createElement('legend');
      legend.textContent = 'Evidence the merchant can supply';
      set.append(legend);
      for (const e of row.evidence) {
        const label = doc.createElement('label');
        const box = doc.createElement('input');
        box.type = 'checkbox';
        box.checked = picked.has(e.kind);
        box.addEventListener('change', () => {
          if (box.checked) picked.add(e.kind);
          else picked.delete(e.kind);
          refresh();
        });
        const note = doc.createElement('span');
        note.className = 'hint';
        note.textContent = ` (${e.answers})`;
        label.append(box, doc.createTextNode(` ${e.label}`), note);
        set.append(label);
      }
      parts.push(set);
    }
    fight.addEventListener('click', () => {
      const evidence = ordered();
      if (evidence.length === 0) return;
      if (isCase) send(`fight:${row.caseId}:${evidence.join(',')}`, 'fightPrearb', { caseId: row.caseId, evidence });
      else send(`fight:${row.chargebackId}:${evidence.join(',')}`, 'fightChargeback', { chargebackId: row.chargebackId, evidence });
    });
    accept.addEventListener('click', () => {
      if (isCase) send(`accept:${row.caseId}`, 'acceptPrearb', { caseId: row.caseId });
      else send(`accept:${row.chargebackId}`, 'acceptChargeback', { chargebackId: row.chargebackId });
    });
    actions.append(...(row.evidence.length > 0 ? [fight, accept] : [accept]));
    parts.push(chance, actions);
    article.append(...parts);
    refresh();
    return article;
  };

  let open = false;
  let drawnFrom: GameState | null = null;
  return {
    element,
    get open() {
      return open;
    },
    setOpen(value) {
      open = value;
      element.hidden = !value;
    },
    update(state) {
      if (!disputesInputsChanged(drawnFrom, state)) return;
      drawnFrom = state;
      const model = disputesModel(state, params);
      const byId = new Map(state.disputes.items.map((c) => [c.id, c]));
      const openCases = new Set(model.prearb.map((row) => row.caseId));
      for (const id of chosen.keys()) if (byId.get(id)?.status !== 'open' && !openCases.has(id)) chosen.delete(id);
      if (model.open.length === 0) queue.body.replaceChildren(list(doc, [], 'No chargebacks to answer.'));
      else queue.body.replaceChildren(...model.open.map((row) => draw(row, byId.get(row.chargebackId) as Chargeback)));
      fighting.body.replaceChildren(list(doc, model.fighting, 'No fights waiting.'));
      resolved.body.replaceChildren(list(doc, model.resolved, 'No outcomes yet.'));
      const showCases = prearbOf(state).enabled || model.prearbResolved.length > 0 || model.prearbFighting.length > 0 || model.prearb.length > 0;
      cases.element.hidden = !showCases;
      caseFights.element.hidden = !showCases;
      caseOutcomes.element.hidden = !showCases;
      if (model.prearb.length === 0) caseList.replaceChildren(list(doc, [], 'No pre-arbitration cases to answer.'));
      else caseList.replaceChildren(...model.prearb.map((row) => draw(row, byId.get(row.chargebackId) as Chargeback)));
      caseFights.body.replaceChildren(list(doc, model.prearbFighting, 'No pre-arbitration fights waiting.'));
      caseOutcomes.body.replaceChildren(list(doc, model.prearbResolved, 'No pre-arbitration outcomes yet.'));
      const refunded = refundsModel(state);
      refundsNote.textContent = refunded.explanation;
      refundsList.replaceChildren(list(doc, refunded.items, 'No refunds yet.'));
    },
  };
}
