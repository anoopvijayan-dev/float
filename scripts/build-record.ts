// Generates the build record at docs/record/ (R64): a readable page made at build time from the
// Bridgie files on the owner's publish list (site/record/publish.json), and from nothing else.
// Within those files it leaves out the decisions the list names by id (D14 and D21, the employer
// policy questions, by default: question, options and answer alike) and any Markdown section whose
// heading the list names (LinkedIn analytics, D29). A LinkedIn analytics figure written anywhere else,
// such as on the bet's Baseline line or in a decision's answer, is left out where it stands (F1).
// Before anything is written, the page's text is
// searched for the text of everything left out, and the build fails rather than publish a page that
// still holds any of it, quoted whole or cut short. Every file is shown as text, never as markup, and
// the page carries the site's CSP and, before launch, noindex like the preview (R77, R80).
// Called by scripts/build.ts.

import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Flags } from '../src/params/flags.ts';
import { CSP } from './csp.ts';

const REPO_ROOT = resolve(import.meta.dirname, '..');
const SOURCE_DIR = join(REPO_ROOT, 'site', 'record');
export const PUBLISH_LIST = join(SOURCE_DIR, 'publish.json');
export const RECORD_TEMPLATE = join(SOURCE_DIR, 'index.html');
const RECORD_CSS = 'record.css';
const GAME_ICON = join(REPO_ROOT, 'src', 'icon.svg');
export const RECORD_DIR = 'record';

export type PublishKind = 'markdown' | 'decisions' | 'tests';

export interface PublishEntry {
  readonly title: string;
  /** A Bridgie file, relative to the repository: always under .bridgie/. */
  readonly path: string;
  /** How it is shown: Markdown as text, the decision log as entries, tasks.json as test results. */
  readonly kind: PublishKind;
  /** Not written yet is fine (acceptance comes last); otherwise a missing file fails the build. */
  readonly optional?: boolean;
}

export interface LeaveOut {
  /** Decision ids left out wherever they are published: the entry in the log and the lines led by the id. */
  readonly decisions: readonly string[];
  /** Markdown sections left out, with their subsections, when a heading contains one of these. */
  readonly sections: readonly string[];
}

export interface PublishList {
  /** Where the left-out decisions' text is read from, to check the page holds none of it. */
  readonly decisionLog: string | null;
  readonly files: readonly PublishEntry[];
  readonly leaveOut: LeaveOut;
}

/** Reads a repository file by its path in the publish list, or null when there is none. */
export type ReadFile = (path: string) => string | null;

/** Text that must not appear in the page, and what it was left out as. */
export interface Forbidden {
  readonly source: string;
  readonly text: string;
}

const KINDS: readonly PublishKind[] = ['markdown', 'decisions', 'tests'];
const BRIDGIE_PATH = /^\.bridgie\/[\w.-]+(\/[\w.-]+)*$/;
const DECISION_ID = /^D\d+$/;

function fail(message: string): never {
  throw new Error(`publish list: ${message}`);
}

function object(value: unknown, where: string, keys: readonly string[]): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) fail(`${where || 'the list'} must be an object`);
  for (const key of Object.keys(value)) if (!keys.includes(key)) fail(`unknown key ${where === '' ? '' : `${where}.`}${key}`);
  return value as Record<string, unknown>;
}

function text(value: unknown, where: string): string {
  if (typeof value !== 'string' || value.trim() === '') fail(`${where} must be text`);
  return value;
}

function bridgiePath(value: unknown, where: string): string {
  if (typeof value !== 'string' || !BRIDGIE_PATH.test(value) || value.split('/').some((s) => s === '.' || s === '..')) {
    fail(`${where} must be a file path under .bridgie/`);
  }
  return value;
}

function strings(value: unknown, where: string): string[] {
  if (!Array.isArray(value)) fail(`${where} must be a list`);
  return value.map((v, i) => text(v, `${where}[${i}]`));
}

/** Checks the owner's publish list; anything unexpected fails the build rather than publish by accident. */
export function parsePublishList(source: string): PublishList {
  let raw: unknown;
  try {
    raw = JSON.parse(source);
  } catch (error) {
    fail(`not JSON (${error instanceof Error ? error.message : String(error)})`);
  }
  const top = object(raw, '', ['about', 'decisionLog', 'files', 'leaveOut']);
  if (!Array.isArray(top.files) || top.files.length === 0) fail('files must list at least one file');
  const files = top.files.map((f, i): PublishEntry => {
    const where = `files[${i}]`;
    const entry = object(f, where, ['title', 'path', 'kind', 'optional']);
    if (!KINDS.includes(entry.kind as PublishKind)) fail(`${where}.kind must be markdown, decisions or tests`);
    if (entry.optional !== undefined && typeof entry.optional !== 'boolean') fail(`${where}.optional must be true or false`);
    return {
      title: text(entry.title, `${where}.title`),
      path: bridgiePath(entry.path, `${where}.path`),
      kind: entry.kind as PublishKind,
      ...(entry.optional === undefined ? {} : { optional: entry.optional }),
    };
  });
  const leave = object(top.leaveOut, 'leaveOut', ['decisions', 'sections']);
  const decisions = strings(leave.decisions, 'leaveOut.decisions');
  decisions.forEach((id, i) => {
    if (!DECISION_ID.test(id)) fail(`leaveOut.decisions[${i}] must be a decision id such as D14`);
  });
  const sections = strings(leave.sections, 'leaveOut.sections');
  const decisionLog = top.decisionLog === undefined ? null : bridgiePath(top.decisionLog, 'decisionLog');
  if (decisionLog === null && decisions.length > 0) fail(`decisionLog is needed to leave out ${decisions.join(', ')}`);
  return { decisionLog, files, leaveOut: { decisions, sections } };
}

export function readPublishList(path = PUBLISH_LIST): PublishList {
  return parsePublishList(readFileSync(path, 'utf8'));
}

// ---- Markdown, shown as text ----

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Inline Markdown: code spans, bold, and links shown as their text and address. Everything else is text. */
function inline(source: string): string {
  return source
    .split(/(`[^`]+`)/)
    .map((part, i) => {
      if (i % 2 === 1) return `<code>${escapeHtml(part.slice(1, -1))}</code>`;
      return escapeHtml(part)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1 ($2)');
    })
    .join('');
}

const HEADING = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const LIST_ITEM = /^(\s*)([-*+]|\d+\.)\s+(.*)$/;
const FENCE = /^\s*```/;
const TABLE_SEPARATOR = /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/;

const startsBlock = (line: string) => HEADING.test(line) || LIST_ITEM.test(line) || FENCE.test(line) || /^\s*>/.test(line) || /^\s*\|/.test(line);

const cells = (row: string) =>
  row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

interface Item {
  readonly indent: number;
  readonly ordered: boolean;
  text: string;
}

const continuesList = (first: Item, next: RegExpExecArray | null) => next !== null && (next[1].length > first.indent || /\d/.test(next[2]) === first.ordered);

function renderItems(items: readonly Item[], from: number, to: number): string {
  const indent = items[from].indent;
  const tag = items[from].ordered ? 'ol' : 'ul';
  let html = '';
  let i = from;
  while (i < to) {
    let j = i + 1;
    while (j < to && items[j].indent > indent) j++;
    html += `<li>${inline(items[i].text)}${j > i + 1 ? renderItems(items, i + 1, j) : ''}</li>`;
    i = j;
  }
  return `<${tag}>${html}</${tag}>`;
}

/** Markdown as HTML in which every character of the source is text: headings sit under the file's own <h2>. */
export function renderMarkdown(source: string): string {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (line.trim() === '') {
      i++;
    } else if (FENCE.test(line)) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !FENCE.test(lines[i])) code.push(lines[i++]);
      i++;
      blocks.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`);
    } else if (HEADING.test(line)) {
      const [, hashes, title] = HEADING.exec(line) as RegExpExecArray;
      const level = Math.min(6, hashes.length + 2);
      blocks.push(`<h${level}>${inline(title)}</h${level}>`);
      i++;
    } else if (/^\s*\|/.test(line) && i + 1 < lines.length && TABLE_SEPARATOR.test(lines[i + 1])) {
      const head = cells(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]));
      blocks.push(
        `<div class="scroll"><table><thead><tr>${head.map((c) => `<th scope="col">${inline(c)}</th>`).join('')}</tr></thead>` +
          `<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`,
      );
    } else if (/^\s*>/.test(line)) {
      const quoted: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) quoted.push(lines[i++].replace(/^\s*> ?/, ''));
      blocks.push(`<blockquote>${renderMarkdown(quoted.join('\n')).replace(/\n/g, '')}</blockquote>`);
    } else if (LIST_ITEM.test(line)) {
      const items: Item[] = [];
      while (i < lines.length) {
        const current = lines[i];
        const item = LIST_ITEM.exec(current);
        if (item !== null) {
          items.push({ indent: item[1].length, ordered: /\d/.test(item[2]), text: item[3] });
          i++;
        } else if (current.trim() !== '' && !startsBlock(current)) {
          items[items.length - 1].text += ` ${current.trim()}`;
          i++;
        } else if (current.trim() === '' && i + 1 < lines.length && continuesList(items[0], LIST_ITEM.exec(lines[i + 1]))) {
          // A blank line between items of one list; a list of the other kind after it is a new list.
          i++;
        } else break;
      }
      blocks.push(renderItems(items, 0, items.length));
    } else {
      const para: string[] = [];
      while (i < lines.length && lines[i].trim() !== '' && (para.length === 0 || !startsBlock(lines[i]))) para.push(lines[i++].trim());
      blocks.push(`<p>${inline(para.join(' '))}</p>`);
    }
  }
  return blocks.join('\n');
}

// ---- Leaving out ----

/** The words of a line of Markdown, without its list marker, heading marks, quote mark or table pipes. */
const plainLine = (line: string) =>
  line
    .replace(/^\s*(?:[-*+]|\d+\.)\s+/, '')
    .replace(/^\s*#{1,6}\s+/, '')
    .replace(/^\s*>\s?/, '')
    .replace(/\|/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export interface LeftOut {
  /** The file with front matter, left-out decisions' lines and left-out sections taken out. */
  readonly text: string;
  /** Each line taken out of a left-out section, as plain text. */
  readonly removed: readonly string[];
  /** The same, with the section name it was left out under, for the leak check. */
  readonly forbidden: readonly Forbidden[];
}

/** Takes out of a Markdown file what the list leaves out (R64). The front matter is never published. */
export function leaveOutMarkdown(source: string, leaveOut: LeaveOut): LeftOut {
  let lines = source.replace(/\r\n?/g, '\n').split('\n');
  if (lines[0] === '---') {
    const end = lines.indexOf('---', 1);
    lines = end === -1 ? [] : lines.slice(end + 1);
  }
  const ids = leaveOut.decisions.join('|');
  const idItem = ids === '' ? null : new RegExp(`^(\\s*)(?:[-*+]|\\d+\\.)\\s+(?:\\[[ xX]\\]\\s+)?(?:\\d{4}-\\d{2}-\\d{2}\\s+)?(?:${ids})(?=:|\\s\\()`);
  const idRow = ids === '' ? null : new RegExp(`^\\s*\\|\\s*(?:${ids})\\s*\\|`);
  const sectionNames = leaveOut.sections.map((s) => s.toLowerCase());
  const kept: string[] = [];
  const removed: string[] = [];
  const forbidden: Forbidden[] = [];
  let inFence = false;
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (FENCE.test(line)) inFence = !inFence;
    const heading = inFence ? null : HEADING.exec(line);
    const section = heading === null ? undefined : leaveOut.sections[sectionNames.findIndex((n) => heading[2].toLowerCase().includes(n))];
    if (heading !== null && section !== undefined) {
      const level = heading[1].length;
      i++;
      let fence = false;
      while (i < lines.length) {
        if (FENCE.test(lines[i])) fence = !fence;
        const next = fence ? null : HEADING.exec(lines[i]);
        if (next !== null && next[1].length <= level) break;
        const plain = plainLine(lines[i]);
        if (plain !== '' && !FENCE.test(lines[i])) {
          removed.push(plain);
          forbidden.push({ source: section, text: plain });
        }
        i++;
      }
      continue;
    }
    const item = idItem === null ? null : idItem.exec(line);
    // Inside a code block a left-out id's line is still that decision's text: it goes alone
    // (hardener sweep, seed 20261206).
    if (item !== null && inFence) {
      i++;
      continue;
    }
    if (item !== null) {
      const indent = item[1].length;
      const under = (l: string) => (/^\s*/.exec(l) as RegExpExecArray)[0].length > indent;
      i++;
      // The item's continuation lines and nested items go with it.
      const skipItemLines = () => {
        // A fence ends it, so the code-block state above stays right.
        while (i < lines.length && lines[i].trim() !== '' && !FENCE.test(lines[i])) {
          const nested = LIST_ITEM.exec(lines[i]);
          if (nested !== null ? nested[1].length <= indent : startsBlock(lines[i]) && !under(lines[i])) break;
          i++;
        }
      };
      skipItemLines();
      // So do its later paragraphs and items: after blank lines, anything indented past its marker.
      for (;;) {
        let j = i;
        while (j < lines.length && lines[j].trim() === '') j++;
        if (j === i || j >= lines.length || FENCE.test(lines[j]) || !under(lines[j])) break;
        i = j;
        skipItemLines();
      }
      continue;
    }
    if (idRow !== null && idRow.test(line)) {
      i++;
      continue;
    }
    kept.push(line);
    i++;
  }
  return { text: kept.join('\n'), removed, forbidden };
}

// ---- LinkedIn analytics figures (F1, D29) ----

/** What LinkedIn analytics counts: a figure next to one of these is the owner's analytics. */
const METRIC =
  "(?:(?:post|profile|page|unique)\\s+)?(?:impressions?|views?|visits?|reach|followers?|engagement\\s+rate|engagements?|reactions?|likes?|comments?|reposts?|shares?|click-through\\s+rate|clicks?|ctr|members\\s+reached)";
/** A figure: 1240, 1,240, 1.2k, 18k, 4.2%. Not a multiplier (3x), a lower bound (3+), part of an id (R64) or of a date. */
const NUMBER = "(?<![\\w.,/-])\\d+(?:[.,]\\d+)*(?:\\s?[km](?![a-z]))?%?(?![\\w+×/-]|[.,]\\d)";
/** Words allowed between a figure and the metric it counts: "1,240 median impressions". */
const QUALIFIER = '(?:\\s+(?:median|average|avg|total|monthly|weekly|daily|linkedin|organic|new))';
const FIGURE = new RegExp(
  [
    // "impressions: 1,240", "median impressions of 1240", "followers were ~3,100", "reach = 18k"
    `(?<=\\b${METRIC}(?:\\s*[:=~]\\s*|\\s+(?:of|was|were|is|are|at|around|about|roughly|approximately|averaged|averaging|hit|reached)\\s+|\\s+)+~?)${NUMBER}`,
    // "impressions of my last 10 posts: 1,234": the metric, a few words, then the figure it was
    `(?<=\\b${METRIC}(?:\\s+[\\w'’]+){1,6}(?:\\s*[:=]\\s*|\\s+(?:was|were|is|are|averaged|=)\\s+)~?)${NUMBER}`,
    // "1,240 impressions", "1.2k post impressions", "37 reactions"
    `${NUMBER}(?=${QUALIFIER}{0,2}\\s+${METRIC}\\b)`,
  ].join('|'),
  'gi',
);
const FIGURE_LEFT_OUT = '[figure left out]';

/** The text with every LinkedIn analytics figure in it replaced by "[figure left out]" (F1, D29). */
export function leaveOutFigures(text: string): string {
  return text.replace(FIGURE, FIGURE_LEFT_OUT);
}

/** The LinkedIn analytics figures a page or text still holds, each with the words around it. */
export function findFigures(htmlOrText: string): string[] {
  const text = htmlOrText
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? m;
      return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    })
    .replace(/\s+/g, ' ');
  return [...text.matchAll(FIGURE)].map((m) => text.slice(Math.max(0, m.index - 30), m.index + m[0].length + 30).trim());
}

const ENTITIES: Record<string, string> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ' };

/** The words a reader sees, lower case, with markup, entities and punctuation gone. */
function words(htmlOrText: string): string[] {
  return htmlOrText
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? m;
      return String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    })
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .split(/[^\p{L}\p{N}']+/u)
    .map((w) => w.replace(/^'+|'+$/g, ''))
    .filter((w) => w !== '');
}

/** Words in a row that make a left-out text recognisable even when it is cut short. */
const RUN = 8;
/** Shorter texts ("Don't know") are ordinary words, not anything left out. */
const MIN_WORDS = 3;

/**
 * Left-out texts the page still holds: a text of up to eight words anywhere in it whole, or any eight
 * words in a row of a longer one, ignoring case, markup and punctuation.
 */
export function findLeaks(html: string, forbidden: readonly Forbidden[]): string[] {
  const page = ` ${words(html).join(' ')} `;
  const leaks: string[] = [];
  for (const f of forbidden) {
    const w = words(f.text);
    if (w.length < MIN_WORDS) continue;
    const runs = w.length <= RUN ? [w] : Array.from({ length: w.length - RUN + 1 }, (_, k) => w.slice(k, k + RUN));
    if (runs.some((run) => page.includes(` ${run.join(' ')} `))) leaks.push(`${f.source} (“${f.text}”)`);
  }
  return [...new Set(leaks)];
}

// ---- The decision log and the test results ----

interface Decision {
  readonly id: string;
  readonly type?: string;
  readonly raised_by?: { readonly seat?: string };
  readonly context?: string;
  readonly options?: readonly string[];
  readonly status?: string;
  readonly answer?: string | null;
  readonly free_text?: string | null;
  readonly decided_at?: string | null;
}

function decisionsOf(source: string, path: string): Decision[] {
  const parsed = JSON.parse(source) as { decisions?: unknown };
  if (!Array.isArray(parsed.decisions)) throw new Error(`Build record: ${path} has no decisions list`);
  return parsed.decisions as Decision[];
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');

/** Each kept decision: who raised it (by seat, never by person or machine), the question, the options and the answer. */
function renderDecisions(decisions: readonly Decision[], leaveOut: LeaveOut): string {
  return decisions
    .filter((d) => !leaveOut.decisions.includes(d.id))
    .map((d) => {
      const head = [d.id, str(d.type).replace(/_/g, ' '), d.raised_by?.seat === undefined ? '' : `raised by ${d.raised_by.seat}`].filter((s) => s !== '').join(' · ');
      const parts = [`<h3 id="${escapeHtml(d.id.toLowerCase())}">${escapeHtml(head)}</h3>`];
      if (str(d.context) !== '') parts.push(`<p>${escapeHtml(leaveOutFigures(str(d.context)))}</p>`);
      const options = (d.options ?? []).filter((o): o is string => typeof o === 'string').map(leaveOutFigures);
      if (options.length > 0) parts.push(`<ul class="options">${options.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}</ul>`);
      const answer = leaveOutFigures([str(d.answer), str(d.free_text)].filter((s) => s !== '').join(' — '));
      if (answer !== '') {
        const date = str(d.decided_at).slice(0, 10);
        parts.push(`<p class="answer">Answer${date === '' ? '' : ` (${escapeHtml(date)})`}: ${escapeHtml(answer)}</p>`);
      } else if (d.status === 'open' || d.status === undefined) {
        parts.push('<p class="answer">Open: not answered yet.</p>');
      } else {
        parts.push(`<p class="answer">Status: ${escapeHtml(str(d.status))}.</p>`);
      }
      return `<article class="decision">${parts.join('')}</article>`;
    })
    .join('\n');
}

interface Task {
  readonly id: string;
  readonly title?: string;
  readonly status?: string;
  readonly evidence?: string | null;
}

interface Criterion {
  readonly id?: string;
  readonly tier?: string;
  readonly check?: string;
  readonly result?: string;
}

/** Where a task's evidence file sits in the repository: its path from .bridgie/ on, whatever machine wrote it. */
function evidencePath(recorded: string): string | null {
  const at = recorded.lastIndexOf('.bridgie/');
  if (at === -1) return null;
  const path = recorded.slice(at);
  return BRIDGIE_PATH.test(path) && !path.split('/').includes('..') ? path : null;
}

/** Each task with its status and, once verified, each check the verifier ran and its result. */
function renderTests(source: string, read: ReadFile): string {
  const parsed = JSON.parse(source) as { tasks?: unknown };
  if (!Array.isArray(parsed.tasks)) throw new Error('Build record: the tasks file has no tasks list');
  return (parsed.tasks as Task[])
    .map((t) => {
      const line = `<strong>${escapeHtml(t.id)}</strong> ${escapeHtml(str(t.title))}: ${escapeHtml(str(t.status))}.`;
      if (typeof t.evidence !== 'string' || t.evidence === '') return `<article class="task"><p>${line}</p></article>`;
      const path = evidencePath(t.evidence);
      const evidence = path === null ? null : read(path);
      if (evidence === null) return `<article class="task"><p>${line} Its evidence file is not in the repository.</p></article>`;
      const criteria = ((JSON.parse(evidence) as { criteria?: unknown }).criteria ?? []) as Criterion[];
      const rows = criteria
        .map((c) => `<tr><td>${escapeHtml(str(c.id))}</td><td>${escapeHtml(str(c.tier))}</td><td>${escapeHtml(str(c.check))}</td><td>${escapeHtml(str(c.result))}</td></tr>`)
        .join('');
      return (
        `<article class="task"><p>${line}</p><div class="scroll"><table><thead><tr><th scope="col">Check</th><th scope="col">Tier</th>` +
        `<th scope="col">What was checked</th><th scope="col">Result</th></tr></thead><tbody>${rows}</tbody></table></div></article>`
      );
    })
    .join('\n');
}

// ---- The page ----

const slug = (title: string) =>
  title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const andList = (items: readonly string[]) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

function leftOutSentence(leaveOut: LeaveOut): string {
  const parts = [
    ...(leaveOut.decisions.length === 0 ? [] : [`${leaveOut.decisions.length === 1 ? 'decision' : 'decisions'} ${andList(leaveOut.decisions)}`]),
    ...(leaveOut.sections.length === 0 ? [] : [`any section marked ${andList(leaveOut.sections)}`]),
  ];
  return parts.length === 0 ? 'Nothing is left out of the files listed.' : `Left out: ${parts.join(', and ')}.`;
}

function fill(html: string, name: string, content: string): string {
  const placeholder = `<!-- record:${name} -->`;
  if (!html.includes(placeholder)) throw new Error(`The record template has no ${placeholder} placeholder`);
  return html.split(placeholder).join(content);
}

/** The texts the page must not hold: every left-out decision's question, options and answer. */
function leftOutDecisions(list: PublishList, read: ReadFile): Forbidden[] {
  if (list.leaveOut.decisions.length === 0 || list.decisionLog === null) return [];
  const source = read(list.decisionLog);
  if (source === null) throw new Error(`Build record: the decision log ${list.decisionLog} is missing, so D-ids cannot be left out safely`);
  const decisions = decisionsOf(source, list.decisionLog);
  return list.leaveOut.decisions.flatMap((id) => {
    const d = decisions.find((x) => x.id === id);
    if (d === undefined) throw new Error(`Build record: ${id} is to be left out but is not in ${list.decisionLog}`);
    return [str(d.context), str(d.answer), str(d.free_text), ...(d.options ?? []).map(str)].filter((t) => t !== '').map((t) => ({ source: id, text: t }));
  });
}

/** The record page for this list, read through `read`. Throws rather than return a page holding left-out text. */
export function renderRecord(list: PublishList, read: ReadFile, template: string, flags: Flags): string {
  const forbidden = leftOutDecisions(list, read);
  const sections = list.files.map((entry) => {
    const source = read(entry.path);
    let body: string;
    if (source === null) {
      if (entry.optional !== true) throw new Error(`Build record: ${entry.path} is on the publish list but missing`);
      body = '<p>Not written yet.</p>';
    } else if (entry.kind === 'markdown') {
      const left = leaveOutMarkdown(source, list.leaveOut);
      forbidden.push(...left.forbidden);
      body = renderMarkdown(leaveOutFigures(left.text));
    } else if (entry.kind === 'decisions') {
      body = renderDecisions(decisionsOf(source, entry.path), list.leaveOut);
    } else {
      body = renderTests(source, read);
    }
    const id = slug(entry.title);
    return {
      id,
      title: entry.title,
      html: `<section aria-labelledby="${id}">\n<h2 id="${id}">${escapeHtml(entry.title)}</h2>\n<p class="source">From <code>${escapeHtml(entry.path)}</code></p>\n${body}\n</section>`,
    };
  });

  const charset = /<meta\s+charset=[^>]*>/i.exec(template);
  if (charset === null) throw new Error('The record template needs <meta charset> first in <head>');
  const metas = [`<meta http-equiv="Content-Security-Policy" content="${CSP}">`, ...(flags.launch ? [] : ['<meta name="robots" content="noindex, nofollow">'])];
  const at = charset.index + charset[0].length;
  let html = `${template.slice(0, at)}\n${metas.join('\n')}${template.slice(at)}`;
  html = fill(html, 'back', `<a href="${flags.launch ? '../' : '../play/'}">Back to the game</a>`);
  html = fill(html, 'left-out', escapeHtml(leftOutSentence(list.leaveOut)));
  html = fill(html, 'contents', `<ul>${sections.map((s) => `<li><a href="#${s.id}">${escapeHtml(s.title)}</a></li>`).join('')}</ul>`);
  html = fill(html, 'sections', sections.map((s) => s.html).join('\n'));

  const leaks = findLeaks(html, forbidden);
  if (leaks.length > 0) throw new Error(`Build record would publish left-out text: ${leaks.join('; ')}`);
  const figures = findFigures(html);
  if (figures.length > 0) throw new Error(`Build record would publish a LinkedIn analytics figure: ${figures.map((f) => `“${f}”`).join('; ')}`);
  return html;
}

/** Reads a listed file from the repository; the list's paths are checked to stay under .bridgie/. */
export function repositoryReader(root: string): ReadFile {
  return (path) => {
    const file = join(root, path);
    return existsSync(file) ? readFileSync(file, 'utf8') : null;
  };
}

/**
 * Writes docs/record/ afresh and returns the page's path. The old record goes first, so a build that
 * fails here leaves no record behind rather than a stale one.
 */
export function writeRecord(docsDir: string, flags: Flags, root = REPO_ROOT, listPath = PUBLISH_LIST): string {
  const dir = join(docsDir, RECORD_DIR);
  rmSync(dir, { recursive: true, force: true });
  const html = renderRecord(readPublishList(listPath), repositoryReader(root), readFileSync(RECORD_TEMPLATE, 'utf8'), flags);
  mkdirSync(dir, { recursive: true });
  const page = join(dir, 'index.html');
  writeFileSync(page, html);
  copyFileSync(join(SOURCE_DIR, RECORD_CSS), join(dir, RECORD_CSS));
  // The game's own icon, so the browser never asks the host for a missing /favicon.ico.
  copyFileSync(GAME_ICON, join(dir, 'icon.svg'));
  return page;
}
