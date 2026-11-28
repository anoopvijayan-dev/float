// Seeded sweeps over the T03 shell code that reads untrusted or generated input: the stored
// settings record (R67, R71), the pause rules (R16) and the dev-only seed parameter (R78). Each
// case is generated with its expected result worked out by the generator (from labelled valid and
// invalid values), never by calling the code under test.
import { describe, expect, it } from 'vitest';
import { debugSeed } from '../../src/app/debug.ts';
import { PAUSE_REASONS, PauseController, type PauseReason } from '../../src/app/pause.ts';
import { DEFAULT_SETTINGS, MAX_SETTINGS_LENGTH, parseSettings, withSetting, type SettingKey, type Settings } from '../../src/app/settings-store.ts';

const SEED = 20261128;
const CASES = 3000;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rand = () => number;
const pick = <T>(rand: Rand, list: readonly T[]): T => list[Math.floor(rand() * list.length)];

// [JSON text as written, whether the field may hold it, the value it decodes to]
type Spelling = readonly [text: string, valid: boolean, value: unknown];

const BOOL: readonly Spelling[] = [
  ['true', true, true],
  ['false', true, false],
  ['1', false, 1],
  ['0', false, 0],
  ['"true"', false, 'true'],
  ['null', false, null],
  ['[]', false, []],
  ['{}', false, {}],
];
const FOV: readonly Spelling[] = [
  ['50', true, 50],
  ['100', true, 100],
  ['75', true, 75],
  ['6e1', true, 60],
  ['60.0', true, 60],
  ['9.0e1', true, 90],
  ['49', false, 49],
  ['101', false, 101],
  ['60.5', false, 60.5],
  ['-0', false, -0],
  ['-60', false, -60],
  ['1e400', false, Infinity],
  ['"60"', false, '60'],
  ['null', false, null],
  ['true', false, true],
  ['[60]', false, [60]],
];
const QUALITY: readonly Spelling[] = [
  ['"auto"', true, 'auto'],
  ['"low"', true, 'low'],
  ['"medium"', true, 'medium'],
  ['"high"', true, 'high'],
  ['"\\u0068igh"', true, 'high'],
  ['"AUTO"', false, 'AUTO'],
  ['"low "', false, 'low '],
  ['""', false, ''],
  ['"ultra"', false, 'ultra'],
  ['"<script>"', false, '<script>'],
  ['null', false, null],
  ['1', false, 1],
];
const VERSION: readonly Spelling[] = [
  ['1', true, 1],
  ['1.0', true, 1],
  ['1e0', true, 1],
  ['2', false, 2],
  ['0', false, 0],
  ['"1"', false, '1'],
  ['null', false, null],
  ['true', false, true],
];
const FIELD_SPELLINGS: { readonly [K in SettingKey]: readonly Spelling[] } = {
  desk2d: BOOL,
  reducedMotion: BOOL,
  fov: FOV,
  quality: QUALITY,
  sound: BOOL,
};
const FIELDS = Object.keys(FIELD_SPELLINGS) as SettingKey[];
// Keys the record never reads, some of them prototype keys.
const EXTRA_KEYS = ['"__proto__"', '"constructor"', '"prototype"', '"extra"', '"FOV"', '"fov "', '"toString"'];

/** A key as written: plain or with a JSON escape that decodes to the same name. */
function keyText(rand: Rand, key: string): string {
  if (rand() < 0.2) return `"\\u${key.charCodeAt(0).toString(16).padStart(4, '0')}${key.slice(1)}"`;
  return `"${key}"`;
}

function generateRecord(rand: Rand): { raw: string | null; expected: Settings; label: string } {
  const shape = rand();
  if (shape < 0.03) return { raw: null, expected: DEFAULT_SETTINGS, label: 'nothing stored' };
  if (shape < 0.08) {
    const raw = pick(rand, ['', '{', '[]', 'null', '42', '"x"', 'true', '{"version":1,', '{version:1}', "{'version':1}"]);
    return { raw, expected: DEFAULT_SETTINGS, label: 'not an object' };
  }
  if (shape < 0.1) {
    const raw = pick(rand, ['[{"version":1,"desk2d":true}]', '{"version":1,"desk2d":true}x', ' {"version":1,"desk2d":true} ']);
    // Whitespace around an object is valid JSON; trailing text or an array is not a record.
    const ok = raw.trim().startsWith('{') && raw.trim().endsWith('}');
    return { raw, expected: ok ? { ...DEFAULT_SETTINGS, desk2d: true } : DEFAULT_SETTINGS, label: 'framing' };
  }

  // Each entry: the key it decodes to (null for keys the record never reads) and how it is written.
  const entries: { key: string | null; spelling: Spelling | null; text: string }[] = [];
  const write = (key: string, s: Spelling) =>
    entries.push({ key, spelling: s, text: `${keyText(rand, key)}${pick(rand, [':', ' : ', ':\n'])}${s[0]}` });
  if (rand() < 0.85) write('version', rand() < 0.8 ? VERSION[0] : pick(rand, VERSION));
  for (let i = 0, n = Math.floor(rand() * 9); i < n; i++) {
    const r = rand();
    if (r < 0.15) entries.push({ key: null, spelling: null, text: `${pick(rand, EXTRA_KEYS)}:${pick(rand, ['true', '{"desk2d":true,"fov":90,"version":1}', '1', '"x"'])}` });
    else if (r < 0.2) write('version', pick(rand, VERSION));
    else {
      const key = pick(rand, FIELDS);
      write(key, pick(rand, FIELD_SPELLINGS[key]));
    }
  }
  for (let i = entries.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [entries[i], entries[j]] = [entries[j], entries[i]];
  }
  if (rand() < 0.1) entries.push({ key: null, spelling: null, text: `"pad":"${'x'.repeat(Math.floor(rand() * 1100))}"` });
  const raw = `{${entries.map((e) => e.text).join(',')}}`;
  // JSON.parse keeps the last of duplicate keys.
  const finalOf = new Map<string, Spelling>();
  for (const e of entries) if (e.key !== null && e.spelling !== null) finalOf.set(e.key, e.spelling);
  const version = finalOf.get('version');
  if (raw.length > MAX_SETTINGS_LENGTH || version === undefined || !version[1]) {
    return { raw, expected: DEFAULT_SETTINGS, label: raw.length > MAX_SETTINGS_LENGTH ? 'too long' : 'bad version' };
  }
  const expected: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const key of FIELDS) {
    const s = finalOf.get(key);
    if (s !== undefined && s[1]) expected[key] = s[2];
  }
  return { raw, expected: expected as unknown as Settings, label: 'record' };
}

describe(`parseSettings seeded sweep (seed ${SEED}, ${CASES} records)`, () => {
  it('keeps exactly the valid fields of a well-formed version 1 record and defaults the rest', () => {
    const rand = mulberry32(SEED);
    const labels = new Map<string, number>();
    for (let i = 0; i < CASES; i++) {
      const { raw, expected, label } = generateRecord(rand);
      labels.set(label, (labels.get(label) ?? 0) + 1);
      const got = parseSettings(raw);
      expect(got, `case ${i} (${label}): ${raw}`).toEqual(expected);
      // Always exactly the record's own keys, on a plain object, with nothing inherited.
      expect(Object.keys(got).sort(), `case ${i}`).toEqual(Object.keys(DEFAULT_SETTINGS).sort());
      expect(Object.getPrototypeOf(got), `case ${i}`).toBe(Object.prototype);
      // What parses always survives a save and load unchanged.
      expect(parseSettings(JSON.stringify(got)), `case ${i}`).toEqual(got);
    }
    // The sweep reached every branch it labels.
    for (const label of ['nothing stored', 'not an object', 'framing', 'too long', 'bad version', 'record'])
      expect(labels.get(label) ?? 0, label).toBeGreaterThan(5);
  });

  it('withSetting accepts exactly the values the parser keeps', () => {
    for (const key of FIELDS) {
      for (const [text, valid, value] of FIELD_SPELLINGS[key]) {
        if (valid) expect(withSetting(DEFAULT_SETTINGS, key, value as never)[key], `${key} ${text}`).toEqual(value);
        else expect(() => withSetting(DEFAULT_SETTINGS, key, value as never), `${key} ${text}`).toThrow(RangeError);
      }
    }
  });
});

describe(`pause rules seeded sweep (seed ${SEED}, ${CASES} sequences)`, () => {
  it('runs exactly when no reason is held and reports each change of running once', () => {
    const rand = mulberry32(SEED + 1);
    for (let i = 0; i < CASES; i++) {
      const initial = PAUSE_REASONS.filter(() => rand() < 0.2);
      const model = new Set<PauseReason>(initial);
      const changes: boolean[] = [];
      const expectedChanges: boolean[] = [];
      const pause = new PauseController((running) => changes.push(running), initial);
      const steps: string[] = [];
      for (let s = 0, n = Math.floor(rand() * 40); s < n; s++) {
        const reason = pick(rand, PAUSE_REASONS);
        const wasRunning = model.size === 0;
        if (rand() < 0.5) {
          pause.hold(reason);
          model.add(reason);
          steps.push(`+${reason}`);
        } else {
          pause.release(reason);
          model.delete(reason);
          steps.push(`-${reason}`);
        }
        const nowRunning = model.size === 0;
        if (nowRunning !== wasRunning) expectedChanges.push(nowRunning);
        expect(pause.running, `case ${i}: ${steps.join(' ')}`).toBe(nowRunning);
        expect(pause.reasons, `case ${i}: ${steps.join(' ')}`).toEqual(PAUSE_REASONS.filter((r) => model.has(r)));
      }
      expect(changes, `case ${i}: ${steps.join(' ')}`).toEqual(expectedChanges);
    }
  });
});

describe(`dev-only seed parameter seeded sweep (seed ${SEED}, ${CASES} query strings)`, () => {
  // [as written in the query string, as it decodes]
  const PIECES: [string, string][] = [
    ['0', '0'], ['1', '1'], ['4', '4'], ['9', '9'], ['2', '2'], ['5', '5'],
    ['%33', '3'], ['+', ' '], ['%20', ' '], ['-', '-'], ['.', '.'], ['a', 'a'], ['e', 'e'], ['%2B', '+'],
  ];
  it('takes the first seed parameter only when it is 1 to 10 digits worth at most 2^32 − 1', () => {
    const rand = mulberry32(SEED + 2);
    for (let i = 0; i < CASES; i++) {
      const params: string[] = [];
      let firstSeed: string | null = null;
      for (let p = 0, n = Math.floor(rand() * 4); p < n; p++) {
        const name = pick(rand, ['seed', 'seed', 'x', 'Seed', 'seed ']);
        let written = '';
        let decoded = '';
        const boundary = rand() < 0.1 ? pick(rand, ['4294967295', '4294967296', '9999999999', '0000000000', '00000000001']) : null;
        if (boundary !== null) written = decoded = boundary;
        else
          for (let c = 0, len = Math.floor(rand() * 12); c < len; c++) {
            const [w, d] = rand() < 0.75 ? pick(rand, PIECES.slice(0, 6)) : pick(rand, PIECES);
            written += w;
            decoded += d;
          }
        params.push(`${name}=${written}`);
        if (name === 'seed' && firstSeed === null) firstSeed = decoded;
      }
      const search = params.length === 0 ? '' : `?${params.join('&')}`;
      let expected: number | null = null;
      if (firstSeed !== null && firstSeed.length >= 1 && firstSeed.length <= 10 && [...firstSeed].every((ch) => ch >= '0' && ch <= '9')) {
        const value = BigInt(firstSeed);
        if (value <= 0xffff_ffffn) expected = Number(value);
      }
      expect(debugSeed(search), `case ${i}: ${search}`).toBe(expected);
    }
  });
});
