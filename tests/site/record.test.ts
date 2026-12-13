// The build record (R64): a readable page at /record/, generated at build time from the Bridgie
// files on the owner's publish list (site/record/publish.json) and nothing else. Within those files
// it leaves out the employer-policy questions and answers (D14, D21) and any section marked as
// LinkedIn analytics (D29), and the build fails rather than publish a page that still holds the
// text of anything left out. The page is under the site policy and noindex before launch (R77, R80).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { auditHtml } from '../../scripts/build.ts';
import {
  PUBLISH_LIST,
  RECORD_TEMPLATE,
  findFigures,
  findLeaks,
  leaveOutFigures,
  leaveOutMarkdown,
  parsePublishList,
  readPublishList,
  renderMarkdown,
  renderRecord,
  writeRecord,
  type PublishList,
  type ReadFile,
} from '../../scripts/build-record.ts';
import { DEFAULT_FLAGS } from '../../src/params/flags.ts';

const off = { ...DEFAULT_FLAGS, launch: false };
const on = { ...DEFAULT_FLAGS, launch: true };
const template = readFileSync(RECORD_TEMPLATE, 'utf8');
const ROOT = join(import.meta.dirname, '..', '..');

const D14_CONTEXT = 'Is your employer OK with this? You work in payments and plan to publish a game that models risk rules, reserves and settlement.';
const D14_ANSWER = 'Checked the contract and policy: side projects and posts in this field are allowed without approval';
const D21_ANSWER = 'Allowed; I have read the text';

const DECISIONS = {
  bet: 'founder',
  next_id: 4,
  decisions: [
    {
      id: 'D1',
      type: 'question',
      raised_by: { seat: 'framer', run: 'framer-01' },
      context: 'Who is the primary player?',
      options: ['Payments people', 'Gamers'],
      status: 'answered',
      answer: 'Payments people',
      free_text: null,
      decided_by: 'owner-name',
      decided_at: '2026-11-27T22:01:14.489Z',
      created_at: '2026-11-27T21:54:29.351Z',
      via: { channel: 'cli', os_user: 'root', host: 'vm' },
    },
    {
      id: 'D14',
      type: 'question',
      raised_by: { seat: 'grill', run: 'grill-01' },
      context: D14_CONTEXT,
      options: [D14_ANSWER, 'The policy needs manager or legal sign-off first', 'Not checked yet', "Don't know"],
      status: 'answered',
      answer: D14_ANSWER,
      free_text: null,
      decided_at: '2026-11-27T22:20:38.507Z',
    },
    {
      id: 'D21',
      type: 'question',
      raised_by: { seat: 'chair', run: 'chair-01' },
      context: 'What does your employer’s policy say about side projects and public content in your field (D14)?',
      options: [D21_ANSWER, 'Restricted: no outside paid work, or no public content in my field', "don't know"],
      status: 'answered',
      answer: D21_ANSWER,
      free_text: null,
      decided_at: '2026-11-27T22:20:38.683Z',
    },
    {
      id: 'D3',
      type: 'question',
      raised_by: { seat: 'framer', run: 'framer-01' },
      context: 'Why now?',
      options: ['Nothing changed'],
      status: 'open',
      answer: null,
      free_text: null,
      decided_at: null,
    },
  ],
};

const BET = `---
id: founder
owner: owner-name
---

# The bet

## Who

Payments people.

## Open questions

- D1: Who is the primary player?
- D14: ${D14_CONTEXT}
- D18: What should a reader hire you for? Answer after the D14 check.
- D21: What does your employer's policy say?

## LinkedIn analytics

- Median impressions of the last 10 posts: 1,234
- Profile views in the week: 567

### Per post

- Post one drew 2,345 impressions

## Decision log

- 2026-11-27 D1 (question): Payments people → recorded
- 2026-11-27 D14 (question): ${D14_ANSWER} → recorded
- 2026-11-27 D21 (question): ${D21_ANSWER} → recorded
`;

const TASKS = {
  tasks: [
    { id: 'T01', title: 'Build and preview', status: 'passed', evidence: '/home/user/float/.bridgie/runs/founder/verify-01/evidence.json' },
    { id: 'T02', title: 'Ledger', status: 'todo', evidence: null },
  ],
};

const EVIDENCE = {
  task: 'T01',
  criteria: [
    { id: 'R1', tier: 'adversarial', check: 'Free static site with no sign-up', result: 'pass', artifact: 'tests/build/build.test.ts' },
    { id: 'mechanical:1', tier: 'mechanical', check: 'npm ci', result: 'pass', artifact: '/home/user/float/.bridgie/runs/founder/verify-01/mechanical-1.log' },
  ],
};

const LIST: PublishList = {
  decisionLog: '.bridgie/decisions/founder.json',
  files: [
    { title: 'The bet', path: '.bridgie/bets/founder/bet.md', kind: 'markdown' },
    { title: 'Decision log', path: '.bridgie/decisions/founder.json', kind: 'decisions' },
    { title: 'Test results', path: '.bridgie/specs/founder/tasks.json', kind: 'tests' },
    { title: 'Acceptance', path: '.bridgie/acceptance/founder.md', kind: 'markdown', optional: true },
  ],
  leaveOut: { decisions: ['D14', 'D21'], sections: ['LinkedIn analytics'] },
};

function files(over: Record<string, string | null> = {}): ReadFile {
  const all: Record<string, string | null> = {
    '.bridgie/bets/founder/bet.md': BET,
    '.bridgie/decisions/founder.json': JSON.stringify(DECISIONS),
    '.bridgie/specs/founder/tasks.json': JSON.stringify(TASKS),
    '.bridgie/runs/founder/verify-01/evidence.json': JSON.stringify(EVIDENCE),
    '.bridgie/specs/founder/requirements.md': '# Requirements\n\nR1 says hello.\n',
    ...over,
  };
  return (path) => all[path] ?? null;
}

/** The page's visible text, for checking what a reader sees. */
const visible = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ');

describe('the publish list (R64)', () => {
  it('is the owner’s default: bet, decision log, requirements, design, test results and acceptance, leaving out D14, D21 and LinkedIn analytics', () => {
    const list = readPublishList();
    expect(list.files.map((f) => [f.title, f.path, f.kind, f.optional ?? false])).toEqual([
      ['The bet', '.bridgie/bets/founder/bet.md', 'markdown', false],
      ['Decision log', '.bridgie/decisions/founder.json', 'decisions', false],
      ['Requirements', '.bridgie/specs/founder/requirements.md', 'markdown', false],
      ['Design', '.bridgie/specs/founder/design.md', 'markdown', false],
      ['Test results', '.bridgie/specs/founder/tasks.json', 'tests', false],
      ['Acceptance', '.bridgie/acceptance/founder.md', 'markdown', true],
    ]);
    expect(list.leaveOut).toEqual({ decisions: ['D14', 'D21'], sections: ['LinkedIn analytics'] });
    expect(list.decisionLog).toBe('.bridgie/decisions/founder.json');
    expect(PUBLISH_LIST.endsWith(join('site', 'record', 'publish.json'))).toBe(true);
  });

  type Mutable = { decisionLog?: string; files: Record<string, unknown>[]; leaveOut: { decisions: string[]; sections: string[] } };
  const valid = () => JSON.parse(JSON.stringify(LIST)) as Mutable;

  it('accepts a well-formed list', () => {
    expect(parsePublishList(JSON.stringify(LIST))).toEqual(LIST);
  });

  it.each([
    ['an absolute path', '/etc/passwd'],
    ['a path out of .bridgie', 'src/main.ts'],
    ['a climb out of .bridgie', '.bridgie/../package.json'],
    ['a backslash', '.bridgie\\bets\\founder\\bet.md'],
    ['an empty path', ''],
  ])('refuses %s: only Bridgie files are published', (_why, path) => {
    const list = valid();
    list.files[0] = { ...list.files[0], path };
    expect(() => parsePublishList(JSON.stringify(list))).toThrow(/publish list: .*path/);
  });

  it('refuses unknown keys, kinds and malformed ids', () => {
    expect(() => parsePublishList(JSON.stringify({ ...valid(), extra: 1 }))).toThrow('publish list: unknown key extra');
    const kind = valid();
    kind.files[0] = { ...kind.files[0], kind: 'html' };
    expect(() => parsePublishList(JSON.stringify(kind))).toThrow('publish list: files[0].kind must be markdown, decisions or tests');
    const id = valid();
    id.leaveOut = { ...id.leaveOut, decisions: ['D14', 'd21'] };
    expect(() => parsePublishList(JSON.stringify(id))).toThrow('publish list: leaveOut.decisions[1] must be a decision id such as D14');
    const fileKey = valid();
    fileKey.files[0] = { ...fileKey.files[0], show: 'all' };
    expect(() => parsePublishList(JSON.stringify(fileKey))).toThrow('publish list: unknown key files[0].show');
    expect(() => parsePublishList('{')).toThrow(/publish list: not JSON/);
    expect(() => parsePublishList(JSON.stringify({ ...valid(), files: [] }))).toThrow('publish list: files must list at least one file');
  });

  it('needs a decision log to leave decisions out by id', () => {
    const { decisionLog: _gone, ...rest } = valid();
    void _gone;
    expect(() => parsePublishList(JSON.stringify(rest))).toThrow('publish list: decisionLog is needed to leave out D14, D21');
    expect(parsePublishList(JSON.stringify({ ...rest, leaveOut: { decisions: [], sections: [] } })).decisionLog).toBeNull();
  });
});

describe('markdown, shown as text (R64, R77)', () => {
  it('escapes markup, so nothing in a published file runs or styles the page', () => {
    const html = renderMarkdown('A <script>alert(1)</script> and <img src=x onerror=alert(1)> & "quotes"');
    expect(html).toBe('<p>A &lt;script&gt;alert(1)&lt;/script&gt; and &lt;img src=x onerror=alert(1)&gt; &amp; &quot;quotes&quot;</p>');
    expect(auditHtml(html)).not.toContain('inline <script>');
  });

  it('shows a link as its text and its address, never as a live javascript: link', () => {
    expect(renderMarkdown('[click](javascript:alert(1))')).toBe('<p>click (javascript:alert(1))</p>');
  });

  it('renders headings one level under the file’s own, paragraphs, bold and code', () => {
    expect(renderMarkdown('# Title\n\nSome **bold** and `code`.\nSame paragraph.\n\n## Part\n\n#### Deep\n\n###### Deepest')).toBe(
      [
        '<h3>Title</h3>',
        '<p>Some <strong>bold</strong> and <code>code</code>. Same paragraph.</p>',
        '<h4>Part</h4>',
        '<h6>Deep</h6>',
        '<h6>Deepest</h6>',
      ].join('\n'),
    );
  });

  it('renders nested and ordered lists, with continuation lines', () => {
    expect(renderMarkdown('- one\n  - one a\n    more of one a\n- two\n\n1. first\n2. second')).toBe(
      ['<ul><li>one<ul><li>one a more of one a</li></ul></li><li>two</li></ul>', '<ol><li>first</li><li>second</li></ol>'].join('\n'),
    );
  });

  it('renders tables with a header row, and code blocks as preformatted text', () => {
    expect(renderMarkdown('| A | B |\n|---|---|\n| 1 | <b> |')).toBe(
      '<div class="scroll"><table><thead><tr><th scope="col">A</th><th scope="col">B</th></tr></thead><tbody><tr><td>1</td><td>&lt;b&gt;</td></tr></tbody></table></div>',
    );
    expect(renderMarkdown('```json\n{"a": "<x>"}\n```')).toBe('<pre><code>{&quot;a&quot;: &quot;&lt;x&gt;&quot;}</code></pre>');
    expect(renderMarkdown('> quoted\n> more')).toBe('<blockquote><p>quoted more</p></blockquote>');
  });
});

describe('leaving out what the list names (R64)', () => {
  it('drops the front matter, the left-out decisions’ list items, and LinkedIn analytics sections with their subsections', () => {
    const { text, removed } = leaveOutMarkdown(BET, LIST.leaveOut);
    expect(text).not.toContain('owner: owner-name');
    expect(text).not.toContain('D14:');
    expect(text).not.toContain('D21:');
    expect(text).not.toContain('D14 (question)');
    expect(text).not.toContain('impressions');
    expect(text).not.toContain('Per post');
    expect(text).toContain('- D1: Who is the primary player?');
    expect(text).toContain('- D18: What should a reader hire you for? Answer after the D14 check.');
    expect(text).toContain('## Decision log');
    expect(text).toContain('- 2026-11-27 D1 (question): Payments people → recorded');
    expect(removed).toEqual(
      expect.arrayContaining(['Median impressions of the last 10 posts: 1,234', 'Profile views in the week: 567', 'Post one drew 2,345 impressions']),
    );
  });

  it('keeps a section only named like a left-out one at a higher level after it ends', () => {
    const { text } = leaveOutMarkdown('## LinkedIn analytics\n\nnumbers 1\n\n### Sub\n\nnumbers 2\n\n## Next\n\nkept', LIST.leaveOut);
    expect(text.trim()).toBe('## Next\n\nkept');
  });

  it('drops a table row led by a left-out id', () => {
    const { text } = leaveOutMarkdown('| Id | Q |\n|---|---|\n| D14 | employer |\n| D15 | phones |', LIST.leaveOut);
    expect(text).toBe('| Id | Q |\n|---|---|\n| D15 | phones |');
  });

  it('drops a left-out id’s line inside a code block, and an item’s later paragraphs (hardener sweep, seed 20261206)', () => {
    expect(leaveOutMarkdown('```\n- D14: fenced\n| D21 | row |\nkept\n```', LIST.leaveOut).text).toBe('```\nkept\n```');
    expect(leaveOutMarkdown('- D14: q\n\n  later paragraph\n\n  - later item\n\n- D15: k', LIST.leaveOut).text).toBe('\n- D15: k');
  });

  it('does not take D140 for D14', () => {
    const { text } = leaveOutMarkdown('- D140: kept\n- D14: gone', LIST.leaveOut);
    expect(text).toBe('- D140: kept');
  });
});

describe('the generated record (R64)', () => {
  it('publishes each listed file under its title, with a contents list, and says what is left out', () => {
    const html = renderRecord(LIST, files(), template, off);
    for (const title of ['The bet', 'Decision log', 'Test results', 'Acceptance']) {
      expect(html).toContain(`>${title}</h2>`);
      expect(html).toContain(`>${title}</a></li>`);
    }
    expect(visible(html)).toContain('Not written yet.');
    expect(visible(html)).toContain('Left out: decisions D14 and D21, and any section marked LinkedIn analytics.');
  });

  it('leaves out every file that is not on the list', () => {
    const html = renderRecord(LIST, files(), template, off);
    expect(html).not.toContain('R1 says hello');
    const withReqs = { ...LIST, files: [...LIST.files, { title: 'Requirements', path: '.bridgie/specs/founder/requirements.md', kind: 'markdown' as const }] };
    expect(renderRecord(withReqs, files(), template, off)).toContain('R1 says hello');
  });

  it('shows each kept decision with its question, options and answer, and none of who ran it or where', () => {
    const text = visible(renderRecord(LIST, files(), template, off));
    expect(text).toContain('D1 · question · raised by framer');
    expect(text).toContain('Who is the primary player?');
    expect(text).toContain('Answer (2026-11-27): Payments people');
    expect(text).toContain('D3 · question · raised by framer');
    expect(text).toContain('Open: not answered yet.');
    for (const hidden of ['owner-name', 'os_user', 'root', ' vm', 'framer-01']) expect(text).not.toContain(hidden);
  });

  it('leaves out D14 and D21 wholly: question, options and answer', () => {
    const text = visible(renderRecord(LIST, files(), template, off));
    expect(text).not.toContain('employer OK');
    expect(text).not.toContain(D14_ANSWER);
    expect(text).not.toContain(D21_ANSWER);
    expect(text).not.toContain('Restricted: no outside paid work');
    expect(text).not.toMatch(/\bD14 ·|\bD21 ·/);
    expect(text).not.toContain('1,234');
  });

  it('shows the test results: each task’s status and, where verified, each check and its result', () => {
    const text = visible(renderRecord(LIST, files(), template, off));
    expect(text).toContain('T01 Build and preview: passed');
    expect(text).toContain('R1 adversarial Free static site with no sign-up pass');
    expect(text).toContain('mechanical:1 mechanical npm ci pass');
    expect(text).toContain('T02 Ledger: todo');
    expect(text).not.toContain('/home/user');
  });

  it('says so when a task’s evidence file is not in the repository', () => {
    const text = visible(renderRecord(LIST, files({ '.bridgie/runs/founder/verify-01/evidence.json': null }), template, off));
    expect(text).toContain('T01 Build and preview: passed. Its evidence file is not in the repository.');
  });

  it('fails when a listed file that is not optional is missing', () => {
    expect(() => renderRecord(LIST, files({ '.bridgie/bets/founder/bet.md': null }), template, off)).toThrow(
      'Build record: .bridgie/bets/founder/bet.md is on the publish list but missing',
    );
  });

  it('fails when a left-out id is not in the decision log, so a typo never leaves nothing out', () => {
    const list = { ...LIST, leaveOut: { ...LIST.leaveOut, decisions: ['D14', 'D99'] } };
    expect(() => renderRecord(list, files(), template, off)).toThrow('Build record: D99 is to be left out but is not in .bridgie/decisions/founder.json');
  });

  it('fails rather than publish the text of a left-out decision quoted elsewhere', () => {
    const quoted = files({ '.bridgie/specs/founder/requirements.md': `# Requirements\n\nThe owner said: ${D21_ANSWER}.` });
    const list = { ...LIST, files: [...LIST.files, { title: 'Requirements', path: '.bridgie/specs/founder/requirements.md', kind: 'markdown' as const }] };
    expect(() => renderRecord(list, quoted, template, off)).toThrow(/Build record would publish left-out text: D21 \(“Allowed; I have read the text”\)/);
  });

  it('fails on a cut-short copy of a left-out question too', () => {
    const cut = files({ '.bridgie/specs/founder/requirements.md': '# Requirements\n\nYou work in payments and plan to publish a game that models risk' });
    const list = { ...LIST, files: [...LIST.files, { title: 'Requirements', path: '.bridgie/specs/founder/requirements.md', kind: 'markdown' as const }] };
    expect(() => renderRecord(list, cut, template, off)).toThrow(/left-out text: D14/);
  });

  it('fails rather than publish a line of the LinkedIn analytics section repeated outside it', () => {
    const bet = BET.replace('- Profile views in the week: 567', '- Profile views in the week: 567\n- Best time to post: Tuesday mornings before the commute');
    const leaked = bet.replace('Payments people.', 'Payments people. Best time to post: Tuesday mornings before the commute');
    expect(() => renderRecord(LIST, files({ '.bridgie/bets/founder/bet.md': leaked }), template, off)).toThrow(
      /left-out text: LinkedIn analytics \(“Best time to post: Tuesday mornings before the commute”\)/,
    );
  });

  it('leaves out a LinkedIn analytics figure repeated outside its section, keeping the words around it (F1)', () => {
    const leaked = BET.replace('Payments people.', 'Payments people. Median impressions of the last 10 posts: 1,234');
    const text = visible(renderRecord(LIST, files({ '.bridgie/bets/founder/bet.md': leaked }), template, off));
    expect(text).toContain('Median impressions of the last 10 posts: [figure left out]');
    expect(text).not.toContain('1,234');
  });

  it('passes the site policy, noindex before launch and indexable after, with the way back to the game (R77, R80)', () => {
    const before = renderRecord(LIST, files(), template, off);
    expect(auditHtml(before, { noindex: true })).toEqual([]);
    expect(before).toContain('<a href="../play/">Back to the game</a>');
    const after = renderRecord(LIST, files(), template, on);
    expect(auditHtml(after, { noindex: false })).toEqual([]);
    expect(after).toContain('<a href="../">Back to the game</a>');
  });
});

describe('LinkedIn analytics figures wherever they are written (F1, R64, D29)', () => {
  const FIGURES = [
    ['Baseline: median impressions 1,240 across my last 10 LinkedIn posts', 'Baseline: median impressions [figure left out] across my last 10 LinkedIn posts'],
    ['median impressions of 1240', 'median impressions of [figure left out]'],
    ['Impressions: 1,240; profile views: 412', 'Impressions: [figure left out]; profile views: [figure left out]'],
    ['my posts usually get 1.2k impressions', 'my posts usually get [figure left out] impressions'],
    ['about 1,240 post impressions and 37 reactions', 'about [figure left out] post impressions and [figure left out] reactions'],
    ['engagement rate 4.2%', 'engagement rate [figure left out]'],
    ['followers were ~3,100', 'followers were ~[figure left out]'],
    ['reach = 18k', 'reach = [figure left out]'],
    ['Baseline: median impressions of my last 10 posts: 1,234', 'Baseline: median impressions of my last 10 posts: [figure left out]'],
  ] as const;

  it.each(FIGURES)('leaves the figure out of “%s” and keeps the words around it', (source, expected) => {
    expect(leaveOutFigures(source)).toBe(expected);
    expect(findFigures(leaveOutFigures(source))).toEqual([]);
    expect(findFigures(source)).not.toEqual([]);
  });

  it('keeps counts, multipliers and dates that are not analytics figures', () => {
    for (const kept of [
      "Baseline: median impressions of the owner's last 10 LinkedIn posts, pulled before posting; 0 work enquiries from posts today.",
      'Target: 3x usual impressions and 3+ enquiries about Bridgie or building work that mention the game.',
      "Kill: the launch post is below the owner's usual reach (1x median impressions) after 7 days.",
      'Read by: 2027-01-15 (7 days after a launch around 2027-01-08).',
      'R64 leaves out any LinkedIn analytics figures (D29).',
    ]) {
      expect(leaveOutFigures(kept)).toBe(kept);
      expect(findFigures(kept)).toEqual([]);
    }
  });

  it('leaves out a baseline figure written on the bet’s Baseline line, which no LinkedIn analytics heading covers', () => {
    const bet = BET.replace('Payments people.', 'Payments people.\n\n- **Baseline:** median impressions 1,240 across the last 10 LinkedIn posts.');
    const text = visible(renderRecord(LIST, files({ '.bridgie/bets/founder/bet.md': bet }), template, off));
    expect(text).toContain('median impressions [figure left out] across the last 10 LinkedIn posts.');
    expect(text).not.toContain('1,240');
  });

  it('leaves out a figure given in a decision’s answer, question or options', () => {
    const log = JSON.parse(JSON.stringify(DECISIONS)) as typeof DECISIONS;
    Object.assign(log.decisions[3], { context: 'Why now? My reach is 9,800 a month.', options: ['Nothing changed', 'Followers: 2,500'], answer: 'Nothing changed', free_text: 'Last post drew 3,456 impressions' });
    const text = visible(renderRecord(LIST, files({ '.bridgie/decisions/founder.json': JSON.stringify(log) }), template, off));
    for (const figure of ['9,800', '2,500', '3,456']) expect(text).not.toContain(figure);
    expect(text).toContain('My reach is [figure left out] a month.');
    expect(text).toContain('Last post drew [figure left out] impressions');
  });

  it('fails rather than publish a figure it could not leave out, such as one in a task title', () => {
    const tasks = { tasks: [{ id: 'T01', title: 'Show 4,500 impressions on the card', status: 'todo', evidence: null }] };
    expect(() => renderRecord(LIST, files({ '.bridgie/specs/founder/tasks.json': JSON.stringify(tasks) }), template, off)).toThrow(
      /would publish a LinkedIn analytics figure: “.*4,500 impressions.*”/,
    );
  });
});

describe('findLeaks', () => {
  it('finds a whole short text and any run of eight words of a long one, ignoring case, markup and punctuation', () => {
    const forbidden = [
      { source: 'D21', text: 'Allowed; I have read the text' },
      { source: 'D14', text: 'one two three four five six seven eight nine ten' },
    ];
    expect(findLeaks('<p>ALLOWED, I have <b>read</b> the text</p>', forbidden)).toEqual(['D21 (“Allowed; I have read the text”)']);
    expect(findLeaks('<p>three four five six seven eight nine ten</p>', forbidden)).toEqual(['D14 (“one two three four five six seven eight nine ten”)']);
    expect(findLeaks('<p>three four five six seven eight nine</p>', forbidden)).toEqual([]);
    expect(findLeaks('<p>I have read the text</p>', forbidden)).toEqual([]);
  });

  it('skips texts too short to tell apart from ordinary words', () => {
    expect(findLeaks('<p>Don’t know</p>', [{ source: 'D14', text: 'Don’t know' }])).toEqual([]);
    expect(findLeaks('<p>not checked yet</p>', [{ source: 'D14', text: 'Not checked yet' }])).toEqual(['D14 (“Not checked yet”)']);
  });
});

describe('the record from this repository (R64)', () => {
  let docs: string;
  beforeEach(() => {
    docs = mkdtempSync(join(tmpdir(), 'record-'));
  });
  afterEach(() => rmSync(docs, { recursive: true, force: true }));

  it('writes docs/record/ with its stylesheet and icon, passing the site policy, with none of D14 or D21', () => {
    const page = writeRecord(docs, off, ROOT);
    expect(page).toBe(join(docs, 'record', 'index.html'));
    expect(existsSync(join(docs, 'record', 'record.css'))).toBe(true);
    expect(existsSync(join(docs, 'record', 'icon.svg'))).toBe(true);
    const html = readFileSync(page, 'utf8');
    expect(auditHtml(html, { noindex: true })).toEqual([]);
    const decisions = JSON.parse(readFileSync(join(ROOT, '.bridgie', 'decisions', 'founder.json'), 'utf8')) as {
      decisions: { id: string; context: string; answer: string | null }[];
    };
    const text = visible(html).toLowerCase();
    for (const d of decisions.decisions.filter((x) => x.id === 'D14' || x.id === 'D21')) {
      expect(text).not.toContain(d.context.slice(0, 60).toLowerCase());
      if (d.answer !== null) expect(text).not.toContain(d.answer.toLowerCase());
    }
    expect(text).not.toMatch(/\bd14 ·|\bd21 ·/);
    for (const title of ['The bet', 'Decision log', 'Requirements', 'Design', 'Test results', 'Acceptance']) expect(html).toContain(`>${title}</h2>`);
    expect(text).toContain('r64 · ubiquitous · risk: security');
    // Nothing in the owner's files today reads as an analytics figure, so nothing is changed (F1).
    expect(text).not.toContain('[figure left out]');
  });

  it('fails the build and leaves no record behind, not even an old one, when the page would hold left-out text', () => {
    const root = mkdtempSync(join(tmpdir(), 'record-root-'));
    try {
      const put = (path: string, body: string) => {
        mkdirSync(join(root, path, '..'), { recursive: true });
        writeFileSync(join(root, path), body);
      };
      put('.bridgie/decisions/founder.json', JSON.stringify(DECISIONS));
      put('.bridgie/bets/founder/bet.md', BET.replace('Payments people.', `Payments people. ${D14_ANSWER}`));
      put('.bridgie/specs/founder/tasks.json', JSON.stringify(TASKS));
      put('list.json', JSON.stringify(LIST));
      mkdirSync(join(docs, 'record'), { recursive: true });
      writeFileSync(join(docs, 'record', 'index.html'), 'an older record');
      expect(() => writeRecord(docs, off, root, join(root, 'list.json'))).toThrow(/left-out text: D14/);
      expect(existsSync(join(docs, 'record'))).toBe(false);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});

// Seeded sweeps against independent models: the generator's escaping, what it leaves out, and the leak check.

function sweepRng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const LEAVE_SWEEP = { decisions: ['D14', 'D21'], sections: ['LinkedIn analytics'] };
const TAGS = /<\/?(?:p|h[1-6]|ul|ol|li|strong|code|pre|blockquote|table|thead|tbody|tr|td|th(?: scope="col")?|div(?: class="scroll")?)>/g;

describe('seeded sweeps (hardener)', () => {
  it('renderMarkdown leaves no raw markup in 3000 random sources (seed 20261205)', () => {
    const r = sweepRng(20261205);
    const alpha = 'ab <>&"\'*`|#->[]()\n\n  1.x:';
    for (let n = 0; n < 3000; n++) {
      let s = '';
      const len = Math.floor(r() * 120);
      for (let i = 0; i < len; i++) s += alpha[Math.floor(r() * alpha.length)];
      const out = renderMarkdown(s).replace(TAGS, '');
      if (/[<>"]/.test(out) || /&(?!amp;|lt;|gt;|quot;)/.test(out)) throw new Error(`seed n=${n}: ${JSON.stringify(s)} -> ${JSON.stringify(out)}`);
    }
  });

  it('leaves out every D14/D21 item (fenced, nested, later paragraphs), table row and LinkedIn analytics section, and nothing else, in 2000 random files (seed 20261206)', () => {
    const r = sweepRng(20261206);
    const pick = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
    const fails: string[] = [];
    for (let n = 0; n < 2000; n++) {
      const lines: string[] = [];
      const secret: string[] = [];
      const keep: string[] = [];
      let k = 0;
      const tok = (kind: 's' | 'k') => { const t = `${kind}tok${n}x${k++}`; (kind === 's' ? secret : keep).push(t); return t; };
      let scope: number | null = null; // level of the analytics heading we're inside
      const sections = 1 + Math.floor(r() * 6);
      for (let s = 0; s < sections; s++) {
        const level = 1 + Math.floor(r() * 4);
        if (scope !== null && level <= scope) scope = null;
        const analytics = r() < 0.35;
        if (analytics && scope === null) scope = level;
        const head = analytics ? pick(['LinkedIn analytics', 'linkedin Analytics (D29)', 'Our LinkedIn analytics']) : `Part ${tok(scope !== null ? 's' : 'k')}`;
        lines.push(`${'#'.repeat(level)} ${head}`, '');
        const items = Math.floor(r() * 6);
        for (let i = 0; i < items; i++) {
          const inside = scope !== null;
          const roll = r();
          if (roll < 0.25) {
            const id = pick(['D14', 'D21']);
            const lead = pick([`- ${id}: `, `- 2026-11-27 ${id} (question): `, `- [ ] ${id}: `, `1. ${id}: `]);
            lines.push(lead + tok('s'));
            if (r() < 0.4) lines.push(`  more ${tok('s')}`);
            if (r() < 0.4) lines.push(`  - nested ${tok('s')}`);
            if (r() < 0.3) lines.push('', `  later paragraph ${tok('s')}`);
          } else if (roll < 0.35) {
            lines.push('| Id | Q |', '|---|---|', `| ${pick(['D14', 'D21'])} | ${tok('s')} |`, `| D15 | ${tok(inside ? 's' : 'k')} |`, '');
          } else if (roll < 0.45) {
            lines.push('```', `# fenced ${tok(inside ? 's' : 'k')}`, `- ${pick(['D14', 'D21'])}: fenced ${tok('s')}`, `| D21 | ${tok('s')} |`, '```');
          } else if (roll < 0.55) {
            lines.push(`- D140: ${tok(inside ? 's' : 'k')}`);
          } else {
            lines.push(`- plain ${tok(inside ? 's' : 'k')}`);
          }
          if (r() < 0.5) lines.push('');
        }
        lines.push('');
      }
      const src = lines.join('\n');
      const html = renderMarkdown(leaveOutMarkdown(src, LEAVE_SWEEP).text);
      for (const t of secret) if (html.includes(t)) fails.push(`n=${n} leaked ${t}\n${src}`);
      for (const t of keep) if (!html.includes(t)) fails.push(`n=${n} dropped ${t}\n${src}`);
      if (fails.length > 3) break;
    }
    expect(fails.slice(0, 2)).toEqual([]);
  });

  it('findLeaks catches a run of a left-out text however it is cased, marked up or punctuated, in 2000 cases (seed 20261207)', () => {
    const r = sweepRng(20261207);
    const vocab = ['employer', 'policy', 'allowed', 'side', 'projects', 'contract', 'read', 'the', 'text', 'approval', 'posts', 'field', 'manager', 'checked'];
    const misses: string[] = [];
    for (let n = 0; n < 2000; n++) {
      const len = 3 + Math.floor(r() * 20);
      const w = Array.from({ length: len }, () => vocab[Math.floor(r() * vocab.length)]);
      const text = w.join(' ');
      // a run of min(len, 8) words, mangled with case, punctuation and markup
      const runLen = Math.min(len, 8);
      const start = Math.floor(r() * (len - runLen + 1));
      const run = w.slice(start, start + runLen).map((x) => (r() < 0.3 ? x.toUpperCase() : x)).map((x) => (r() < 0.2 ? `<b>${x}</b>` : x));
      const sep = () => [' ', ', ', '; ', ' — ', '&nbsp;', '\n'][Math.floor(r() * 6)];
      const html = `<p>intro ${run.reduce((a, x) => a + sep() + x)} outro</p>`;
      if (findLeaks(html, [{ source: 'D14', text }]).length !== 1) misses.push(`n=${n} ${text} | ${html}`);
    }
    expect(misses.slice(0, 3)).toEqual([]);
  });
});
