// The privacy and content audit over the source (R74, R75, R76). Every page of the site is built
// from src/, site/, scripts/ and the holding page in docs/, so these read all of it as text:
// - R74: nothing sets or reads cookies, nothing loads an analytics or tracking script or sends a
//   beacon, the game's only network call is the fetch of its own sound files, and every absolute
//   URL is the site's own, a link the player chooses to open, or a name that is never requested;
// - R75: the only fields a player types into are the optional company name, a rule's value and a
//   pasted save code; no field asks for an email, phone, address, date of birth or card, and every
//   typed field turns the browser's autofill off;
// - R76: no real card network, processor, bank or payment app is named anywhere a page is built
//   from, and no text holds a run of digits as long as a card number.
// tests/e2e/privacy.spec.ts checks the same in a real browser, on every page and during play.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { HOLDING_SOURCE } from '../build/committed-docs.ts';
import { GAME_URL, MAKER_LINKEDIN_URL } from '../../src/ui/share.ts';
import { cardNumberLikeRuns, realNamesIn } from './real-names.ts';

const ROOT = resolve(import.meta.dirname, '../..');
const TEXT_TYPES = new Set(['.ts', '.css', '.html', '.svg', '.json']);

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : TEXT_TYPES.has(extname(path)) ? [path] : [];
  });
}

/** Every source a page of the site is built from, as repo-relative paths with their text. */
// The holding page as committed: at the root before launch, kept at docs/holding/ after it.
const HOLDING_PAGE = relative(ROOT, join(HOLDING_SOURCE, 'index.html')).split(sep).join('/');

const SOURCES: ReadonlyMap<string, string> = new Map(
  [...walk(join(ROOT, 'src')), ...walk(join(ROOT, 'site')), ...walk(join(ROOT, 'scripts')), join(ROOT, 'index.html'), join(HOLDING_SOURCE, 'index.html'), join(HOLDING_SOURCE, 'holding.css')].map((path) => [
    relative(ROOT, path).replaceAll('\\', '/'),
    readFileSync(path, 'utf8'),
  ]),
);

/** Each source file whose text matches `pattern`, with the matches. */
function hits(pattern: RegExp, files: ReadonlyMap<string, string> = SOURCES): Record<string, string[]> {
  const found: Record<string, string[]> = {};
  for (const [file, text] of files) {
    const all = [...text.matchAll(new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`))].map((m) => m[0]);
    if (all.length > 0) found[file] = all;
  }
  return found;
}

describe('the sources the audit reads', () => {
  it('include the game, the notes and record generators, the build and the holding page', () => {
    for (const file of ['src/main.ts', 'src/sim/names.ts', 'src/ui/title.ts', 'site/notes/index.html', 'site/record/index.html', 'scripts/build.ts', 'scripts/csp.ts', 'index.html', HOLDING_PAGE]) {
      expect(SOURCES.has(file), file).toBe(true);
    }
    expect(SOURCES.size).toBeGreaterThan(100);
  });

  it('find a planted cookie, beacon, tracker or outside URL, so a clean result means something', () => {
    const planted = new Map([['planted.ts', "document.cookie = 'a=1'; navigator.sendBeacon('/x'); gtag('event'); fetch('https://cdn.example.com/three.js');"]]);
    expect(Object.keys(hits(COOKIE, planted))).toEqual(['planted.ts']);
    expect(Object.keys(hits(BEACON, planted))).toEqual(['planted.ts']);
    expect(Object.keys(hits(TRACKERS, planted))).toEqual(['planted.ts']);
    expect(hits(ABSOLUTE_URL, planted)).toEqual({ 'planted.ts': ['https://cdn.example.com/three.js'] });
  });
});

// Code, not prose: the holding page and notes promise “no cookies” and “no analytics” in words.
const COOKIE = /\bdocument\s*\.\s*cookie|\[\s*['"]cookie['"]\s*\]|\bcookieStore\b|Set-Cookie/i;
const BEACON = /\bsendBeacon\b|\bnew\s+Image\s*\(\s*\)\s*\.src|\bping\s*=/;
const TRACKERS =
  /google-analytics|googletagmanager|\bgtag\s*\(|\bga\s*\(\s*['"]send|plausible|usefathom|umami|matomo|piwik|segment\.(io|com)|mixpanel|amplitude|hotjar|clarity\.ms|sentry|datadog|newrelic|posthog|cloudflareinsights|licdn\.com|_linkedin_partner_id|facebook\.net|fbq\s*\(|doubleclick|googleanalytics|\banalytics\.js\b/i;
const NETWORK_APIS = /\bfetch\s*\(|XMLHttpRequest|\bWebSocket\b|\bEventSource\b|RTCPeerConnection|importScripts|navigator\.connection/;
const ABSOLUTE_URL = /\b(?:https?:)?\/\/[a-z0-9.-]+\.[a-z]{2,}[^\s'"`)<>,]*/gi;

describe('no cookies, analytics or requests to another origin (R74)', () => {
  it('nothing sets or reads a cookie', () => {
    expect(hits(COOKIE)).toEqual({});
  });

  it('nothing sends a beacon or loads an analytics or tracking script', () => {
    expect(hits(BEACON)).toEqual({});
    expect(hits(TRACKERS)).toEqual({});
  });

  it("the only network call is the sound module's fetch of the game's own audio files", () => {
    expect(hits(NETWORK_APIS)).toEqual({ 'src/app/sound.ts': ['fetch('] });
    // Those files are bundled assets, imported by URL from the game's own public folder.
    const sound = SOURCES.get('src/app/sound.ts') ?? '';
    expect([...sound.matchAll(/import \w+ from '([^']+)'/g)].map((m) => m[1]).filter((p) => p.endsWith('?url'))).toEqual([
      '../../public/audio/alert.wav?url',
      '../../public/audio/ambient.wav?url',
      '../../public/audio/till.wav?url',
    ]);
  });

  it('every absolute URL is the site itself, a link the player opens, or a name never requested', () => {
    expect(hits(ABSOLUTE_URL)).toEqual({
      // The og:image of the holding page's link card: read by LinkedIn's crawler, never by the page.
      [HOLDING_PAGE]: ['https://anoopvijayan-dev.github.io/float/og.jpg'],
      // A placeholder origin the build resolves relative URLs against; never fetched.
      'scripts/build.ts': ['https://site.invalid'],
      // The SVG namespace, a name and not a request.
      'src/icon.svg': ['http://www.w3.org/2000/svg'],
      // The game's own address in the share text, and the maker's profile as a link the player opens.
      'src/ui/share.ts': [GAME_URL, MAKER_LINKEDIN_URL],
    });
  });

  it('the maker link opens only when the player picks it, in a new context with no referrer', () => {
    const share = SOURCES.get('src/ui/share.ts') ?? '';
    expect(share).toContain("link(doc, MAKER_LINKEDIN_URL, LINKEDIN_LINK_TEXT, 'noopener noreferrer')");
    expect(MAKER_LINKEDIN_URL).toBe('https://www.linkedin.com/in/anoop-vijayan-580362128');
    expect(GAME_URL).toBe('https://anoopvijayan-dev.github.io/float/');
  });

  it('no stylesheet or page pulls a font, image or style from elsewhere', () => {
    expect(hits(/@import\s+url\(\s*['"]?(https?:)?\/\/|url\(\s*['"]?(https?:)?\/\/|@font-face/i)).toEqual({});
    expect(hits(/<(script|link|img|iframe|source|audio|video)\b[^>]*\b(src|href)\s*=\s*['"]?(https?:)?\/\//i)).toEqual({});
  });
});

describe('no personal data asked for or collected (R75)', () => {
  const FIELD = /createElement\(\s*'(input|textarea)'\s*\)|el\(\s*doc\s*,\s*'(input|textarea)'\s*\)|<(input|textarea)\b/;

  it('the only places that make a field are the audited ones', () => {
    expect(Object.keys(hits(FIELD)).sort()).toEqual([
      // A read-only box with the unreadable save as a code, to copy.
      'src/ui/continue.ts',
      // A read-only box with the error report, to copy.
      'src/ui/crash.ts',
      // Checkboxes: the evidence to send with a fight.
      'src/ui/panels/disputes.ts',
      // A rule's value: a number or an amount.
      'src/ui/rules-builder.ts',
      // A box to paste a save code into.
      'src/ui/save-code.ts',
      // Checkboxes and the field-of-view slider.
      'src/ui/settings.ts',
      // A read-only box with the result to share.
      'src/ui/share.ts',
      // The optional company name.
      'src/ui/title.ts',
    ]);
  });

  it('the only free-text field for the player is the optional company name, kept on the device', () => {
    expect(hits(/\.type\s*=\s*'text'/)).toEqual({ 'src/ui/rules-builder.ts': [".type = 'text'"], 'src/ui/title.ts': [".type = 'text'"] });
    const title = SOURCES.get('src/ui/title.ts') ?? '';
    expect(title).toContain("'Company name (optional)'");
    expect(title).toContain("'Kept only on this device.'");
    // A rule's value field takes numbers only.
    expect(SOURCES.get('src/ui/rules-builder.ts')).toContain("field.inputMode = 'decimal'");
  });

  it('no field asks for an email, phone, address, birthday, password or card, and autofill is off', () => {
    expect(hits(/\.type\s*=\s*'(email|tel|password|url|date|month|file)'|type="(email|tel|password|url|date|month|file)"/)).toEqual({});
    expect(hits(/\.autocomplete\s*=\s*'(?!off')[^']*'|autocomplete="(?!off")[^"]*"/)).toEqual({});
    expect(Object.keys(hits(/\.autocomplete\s*=\s*'off'/)).sort()).toEqual(['src/ui/rules-builder.ts', 'src/ui/save-code.ts', 'src/ui/title.ts']);
    // No personal-data words as labels of anything to fill in.
    expect(hits(/['"`](Your |Enter your |)(e-?mail|phone( number)?|mobile number|postcode|home address|date of birth|full name|first name|surname|card number)['"`:]/i)).toEqual({});
  });

  it('nothing reads where the player is, their camera, microphone, contacts or device identity', () => {
    expect(hits(/navigator\.(geolocation|mediaDevices|contacts|credentials|getBattery|bluetooth|usb|hid|serial)|getUserMedia|Notification\.requestPermission|deviceMemory|hardwareConcurrency/)).toEqual({});
  });
});

describe('fictional names and last-four card display only (R76)', () => {
  it('no real card network, processor, bank or payment app is named in anything a page is built from', () => {
    const found: Record<string, string[]> = {};
    for (const [file, text] of SOURCES) {
      const names = realNamesIn(text);
      if (names.length > 0) found[file] = names;
    }
    expect(found).toEqual({});
  });

  it('no source holds a run of digits as long as a card number', () => {
    const found: Record<string, string[]> = {};
    for (const [file, text] of SOURCES) {
      const runs = cardNumberLikeRuns(text);
      if (runs.length > 0) found[file] = runs;
    }
    expect(found).toEqual({});
  });

  it('a card is shown only as its last four digits, wherever a panel names it', () => {
    // Every place a card reaches the screen reads the last four digits, and nothing else of it.
    expect(hits(/cardLast4/, new Map([...SOURCES].filter(([f]) => f.startsWith('src/ui/'))))).toEqual({
      'src/ui/panels/auth.ts': ['cardLast4'],
      'src/ui/panels/disputes.ts': ['cardLast4'],
      'src/ui/panels/ledger.ts': ['cardLast4'],
    });
    expect(SOURCES.get('src/ui/panels/auth.ts')).toContain('`•••• ${s.cardLast4}`');
    expect(SOURCES.get('src/ui/panels/disputes.ts')).toContain('`, card •••• ${payment.signals.cardLast4}`');
    expect(SOURCES.get('src/ui/panels/ledger.ts')).toContain('on a card ending ${payment.signals.cardLast4}');
    // The game state has no field for more of a card than that.
    expect(hits(/\b(pan|cardNumber|card_number|fullCard|cvv|cvc|expiry)\b/i, new Map([...SOURCES].filter(([f]) => f.startsWith('src/'))))).toEqual({});
  });
});
