// The first-review report (R62): after the first sponsor bank review that follows the first staff
// mistake, a screen that replaces play shows the run as it stood at that review's cutoff: volume
// settled, margin, losses by cause, the chargeback ratio against the thresholds, reserves and
// collateral held, and the costliest staff mistake with the rule behind it. It offers to keep
// playing in the same run, and links to the model notes, the build record and the maker's LinkedIn
// profile beside the game, so progress is kept, with Share my result (R59, R63).
// Game time stops while it shows (the shell holds its pause). Every figure comes from the report the
// core kept; everything is shown as text only.

import { CHARGEBACK_REASONS, type Params } from '../params/params.ts';
import type { Command, CommandPayloads } from '../sim/core.ts';
import { REASON_LABELS } from '../sim/disputes.ts';
import { MISTAKE_NAMES } from '../sim/staff/mistakes.ts';
import type { GameState } from '../sim/state.ts';
import type { FirstReviewReport } from '../sim/story.ts';
import { formatGameTime, formatMoney } from './format.ts';
import { reviewText } from './hud.ts';
import { endSentence, incidentRuleText } from './incident.ts';
import { holderText } from './panels/disputes.ts';
import { createLinks, createShareControl, shareText, type ShareDevice } from './share.ts';

const plural = (n: number, unit: string) => `${n.toLocaleString('en-GB')} ${unit}${n === 1 ? '' : 's'}`;

const days = (from: number, to: number) => (from === to ? `day ${from}` : `days ${from}–${to}`);

/** One figure of the report: its term and what it says. */
export interface ReportRow {
  readonly term: string;
  readonly text: string;
}

export interface ReportModel {
  readonly heading: string;
  readonly intro: string;
  readonly rows: readonly ReportRow[];
  /** Each cause that lost money, largest first; empty when nothing was lost. */
  readonly losses: readonly string[];
}

/** The losses by cause, largest first, the causes in their usual order on a tie: chargebacks by reason category, then fines. */
export function lossLines(report: FirstReviewReport): string[] {
  const causes = [
    ...CHARGEBACK_REASONS.map((r) => ({ label: `Chargebacks: ${REASON_LABELS[r].split(':')[0].toLowerCase()}`, amount: report.chargebackLosses[r] })),
    { label: 'Sponsor bank fines', amount: report.fines },
  ];
  return causes
    .map((c, i) => ({ ...c, i }))
    .filter((c) => c.amount !== 0)
    .sort((a, b) => b.amount - a.amount || a.i - b.i)
    .map((c) => `${c.label}: ${formatMoney(c.amount)}`);
}

/** The costliest staff mistake by the review, who made it, what kind it was and the rule behind it. */
export function costliestText(state: GameState, report: FirstReviewReport, params: Params): string {
  const c = report.costliest;
  if (c === null) return 'No staff mistake had cost money by the review.';
  const incident = state.incidents.items.find((i) => i.id === c.incidentId);
  if (incident === undefined) throw new RangeError(`no incident ${c.incidentId}`);
  const who = holderText(incident.staffId, state, params);
  const cost = [c.lost > 0 ? `${formatMoney(c.lost)} lost` : null, c.forgone > 0 ? `${formatMoney(c.forgone)} of margin forgone` : null].filter((x) => x !== null).join(' and ');
  const rule = incidentRuleText(incident);
  const behind = rule === null ? 'No rule was behind it: nobody worked the item before its deadline.' : `The rule behind it: ${endSentence(rule)}`;
  return `${who}, ${incident.id}, a “${MISTAKE_NAMES[incident.mistake]}” mistake: ${cost}. ${behind}`;
}

/** What the report says, or null while none is showing. */
export function reportModel(state: GameState, params: Params): ReportModel | null {
  const report = state.story.firstReview ?? null;
  if (report === null || !report.open || state.bank.runEnd !== null) return null;
  const r = report.review;
  const losses = lossLines(report);
  const required = report.collateralRequired === null ? 'none required yet, as nothing has settled' : `${formatMoney(report.collateralRequired)} required at the last settlement`;
  return {
    heading: `Your first review: period ${r.period}, ${days(r.fromDay, r.toDay)}`,
    intro: `The sponsor bank has reviewed its first period since a staff mistake cost money. This is your run at ${formatGameTime(r.day, r.minute)}. You can keep playing in the same run.`,
    rows: [
      { term: 'Volume', text: `${plural(report.settledPayments, 'payment')} settled, worth ${formatMoney(report.settledVolume)}` },
      { term: 'Margin', text: `${formatMoney(report.margin)}: the merchant service charge less interchange and scheme fees` },
      { term: 'Losses by cause', text: report.totalLosses === 0 ? 'Nothing lost' : `${formatMoney(report.totalLosses)} in all, net of what merchants’ funds recovered and fights won back` },
      { term: 'Chargeback ratio', text: reviewText(r) },
      { term: 'Reserves held', text: `${formatMoney(report.reservesHeld)} of merchants’ money` },
      { term: 'Collateral held', text: `${formatMoney(report.collateralHeld)} of your money with the sponsor bank; ${required}` },
      { term: 'Costliest staff mistake', text: costliestText(state, report, params) },
    ],
    losses,
  };
}

export interface ReportActions {
  readonly command: (type: 'keepPlaying', payload: CommandPayloads['keepPlaying']) => Command;
  readonly dispatch: (command: Command) => void;
  /** Where the model notes page is, relative to the game page (see notesHref). */
  readonly notesHref: string;
  /** Where the build record is, relative to the game page (see recordHref). */
  readonly recordHref: string;
  /** The share sheet and clipboard Share my result uses (see browserDevice). */
  readonly device: ShareDevice;
}

export interface ReportScreen {
  readonly element: HTMLElement;
  update(state: GameState): void;
}

export function createReport(doc: Document, params: Params, actions: ReportActions): ReportScreen {
  const element = doc.createElement('section');
  element.className = 'report';
  element.setAttribute('role', 'dialog');
  element.setAttribute('aria-labelledby', 'report-heading');
  element.hidden = true;
  const heading = doc.createElement('h2');
  heading.id = 'report-heading';
  heading.tabIndex = -1;
  const intro = doc.createElement('p');
  const figures = doc.createElement('dl');
  const keep = doc.createElement('button');
  keep.type = 'button';
  keep.className = 'primary';
  keep.textContent = 'Keep playing';
  keep.addEventListener('click', () => actions.dispatch(actions.command('keepPlaying', {})));
  const buttons = doc.createElement('p');
  buttons.className = 'actions';
  buttons.append(keep);
  let latest: GameState | null = null;
  const share = createShareControl(doc, {
    // The run as it stands when the player shares it.
    text: () => (latest === null ? '' : shareText(latest)),
    device: actions.device,
  });
  element.append(heading, intro, figures, buttons, createLinks(doc, actions), share.element);
  let shown: FirstReviewReport | null = null;
  return {
    element,
    update(state) {
      latest = state;
      const model = reportModel(state, params);
      if (model === null) {
        shown = null;
        element.hidden = true;
        return;
      }
      if (state.story.firstReview === shown) return;
      shown = state.story.firstReview ?? null;
      heading.textContent = model.heading;
      intro.textContent = model.intro;
      figures.replaceChildren(
        ...model.rows.flatMap((row) => {
          const term = doc.createElement('dt');
          term.textContent = row.term;
          const text = doc.createElement('dd');
          text.textContent = row.text;
          if (row.term === 'Losses by cause' && model.losses.length > 0) {
            const list = doc.createElement('ul');
            list.append(
              ...model.losses.map((line) => {
                const item = doc.createElement('li');
                item.textContent = line;
                return item;
              }),
            );
            text.append(list);
          }
          return [term, text];
        }),
      );
      element.hidden = false;
      heading.focus();
    },
  };
}
