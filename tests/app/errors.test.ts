// The error boundary (R83): what the error report holds (only the error, the build id, the browser's
// name and version, and the seed), how an error is put into words, which unhandled errors stop the
// game, and the one-shot mark that makes the page reload straight into the last save. The crash
// screen itself is driven in a real browser in tests/e2e/crash.spec.ts.
import { describe, expect, it } from 'vitest';
import {
  ownScripts,
  MAX_ERROR_LENGTH,
  MAX_STACK_LINES,
  RESUME_KEY,
  browserOf,
  errorText,
  isBenign,
  markResume,
  reportText,
  takeResume,
  watchUnhandled,
  type SessionStore,
} from '../../src/app/errors.ts';

const UA = {
  chrome: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.7339.16 Safari/537.36',
  headless: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/140.0.0.0 Safari/537.36',
  edge: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.2903.86',
  opera: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 OPR/115.0.0.0',
  samsung: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36',
  firefox: 'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
  firefoxIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/133.0 Mobile/15E148 Safari/605.1.15',
  chromeIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1',
  safari: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15',
  linkedinIos: 'Mozilla/5.0 (iPhone; CPU iPhone OS 15_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/15.0 Mobile/15E148 Safari/604.1 [LinkedInApp]',
  wkWebView: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [LinkedInApp]',
  linkedinAndroid: 'Mozilla/5.0 (Linux; Android 14; Pixel 7 Build/AP2A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.81 Mobile Safari/537.36 LinkedIn',
};

describe('the browser name and version (R83)', () => {
  it.each([
    ['chrome', 'Chrome 140.0.7339.16'],
    ['headless', 'Chrome 140.0.0.0'],
    ['edge', 'Edge 131.0.2903.86'],
    ['opera', 'Opera 115.0.0.0'],
    ['samsung', 'Samsung Internet 27.0'],
    ['firefox', 'Firefox 133.0'],
    ['firefoxIos', 'Firefox 133.0'],
    ['chromeIos', 'Chrome 131.0.6778.73'],
    ['safari', 'Safari 18.1'],
    ['linkedinIos', 'Safari 15.0 (LinkedIn in-app browser)'],
    ['wkWebView', 'WebKit 605.1.15 (LinkedIn in-app browser)'],
    ['linkedinAndroid', 'Chrome 131.0.6778.81 (LinkedIn in-app browser)'],
  ] as const)('%s → %s', (key, expected) => {
    expect(browserOf(UA[key])).toBe(expected);
  });

  it('names nothing it does not know, and never passes the user agent on', () => {
    expect(browserOf('')).toBe('Unknown browser');
    expect(browserOf('curl/8.5.0')).toBe('Unknown browser');
    // The operating system and device in the user agent stay out of the report.
    for (const ua of Object.values(UA)) expect(browserOf(ua)).not.toMatch(/iPhone|Android|Linux|Windows|Mac|Pixel|SM-/);
  });

  it('reads only the start of an overlong user agent', () => {
    expect(browserOf(`${'x'.repeat(600)} Firefox/1.0`)).toBe('Unknown browser');
    expect(browserOf(`${'x'.repeat(480)} Firefox/1.0`)).toBe('Firefox 1.0');
  });
});

describe('the error in words', () => {
  it('gives an Error’s name and message, then its stack frames', () => {
    const error = new TypeError('cannot read x');
    error.stack = 'TypeError: cannot read x\n    at step (https://site/assets/index.js:1:200)\n    at frame (https://site/assets/index.js:1:300)';
    expect(errorText(error)).toBe('TypeError: cannot read x\n  at step (https://site/assets/index.js:1:200)\n  at frame (https://site/assets/index.js:1:300)');
  });

  it('keeps a stack that does not repeat the message, as WebKit and Firefox write it', () => {
    const error = new RangeError('bad day');
    error.stack = 'step@https://site/assets/index.js:1:200\nframe@https://site/assets/index.js:1:300\n';
    expect(errorText(error)).toBe('RangeError: bad day\n  step@https://site/assets/index.js:1:200\n  frame@https://site/assets/index.js:1:300');
  });

  it('gives the name alone when there is no message, and no frames when there is no stack', () => {
    const error = new Error('');
    error.stack = undefined;
    expect(errorText(error)).toBe('Error');
  });

  it(`keeps at most ${MAX_STACK_LINES} frames`, () => {
    const error = new Error('deep');
    const frames = Array.from({ length: MAX_STACK_LINES + 3 }, (_, i) => `f${i}@x.js:1:${i}`);
    error.stack = frames.join('\n');
    const lines = errorText(error).split('\n');
    expect(lines).toHaveLength(MAX_STACK_LINES + 1);
    expect(lines[MAX_STACK_LINES]).toBe(`  f${MAX_STACK_LINES - 1}@x.js:1:${MAX_STACK_LINES - 1}`);
  });

  it(`is cut at ${MAX_ERROR_LENGTH} characters`, () => {
    expect(errorText('a'.repeat(MAX_ERROR_LENGTH))).toBe('a'.repeat(MAX_ERROR_LENGTH));
    expect(errorText('a'.repeat(MAX_ERROR_LENGTH + 1))).toBe(`${'a'.repeat(MAX_ERROR_LENGTH - 1)}…`);
  });

  it('puts a thrown value that is not an Error into words', () => {
    expect(errorText('plain words')).toBe('plain words');
    expect(errorText(42)).toBe('42');
    expect(errorText(undefined)).toBe('undefined');
    expect(errorText(null)).toBe('null');
    expect(errorText({ name: 'Odd', message: 'shaped' })).toBe('Odd: shaped');
    expect(errorText({ toString: () => { throw new Error('no'); } })).toBe('Unknown error');
    expect(errorText('')).toBe('Unknown error');
  });

  // Found by hardener-51: a thrown value whose getters throw made errorText throw inside the error
  // boundary, so the game stopped and no recovery screen was shown.
  it('never throws, whatever was thrown: getters that throw, a hostile Proxy, a null prototype', () => {
    const boom = () => {
      throw new Error('getter');
    };
    expect(errorText({ get message() { return boom(); } })).toBe('[object Object]');
    expect(errorText({ message: 'kept', get name() { return boom(); } })).toBe('kept');
    expect(errorText({ name: 'E', message: 'kept', get stack() { return boom(); } })).toBe('E: kept');
    expect(errorText(new Proxy({}, { get: boom }))).toBe('Unknown error');
    expect(errorText(Object.create(null))).toBe('Unknown error');
    expect(errorText(Symbol('s'))).toBe('Symbol(s)');
  });

  it(`stays under ${MAX_ERROR_LENGTH} characters and keeps the report's last three lines, over a seeded sweep`, () => {
    // Seed 51, 1000 cases: random messages, names and stacks, some huge, some with "Build:" lines.
    let s = 51;
    const r = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 2 ** 32;
    const text = (n: number) => Array.from({ length: Math.floor(r() * n) }, () => String.fromCharCode(Math.floor(r() * 0x2fff))).join('');
    for (let i = 0; i < 1000; i++) {
      const pick = r();
      const thrown =
        pick < 0.4
          ? Object.assign(new Error(text(5000)), { stack: Array.from({ length: Math.floor(r() * 40) }, () => text(200)).join('\n') })
          : pick < 0.7
            ? { name: text(50), message: `${text(100)}\nBuild: fake\nSeed: 1` }
            : text(4000);
      const error = errorText(thrown);
      expect(error.length).toBeLessThanOrEqual(MAX_ERROR_LENGTH);
      const lines = reportText({ error, build: 'b', browser: 'B', seed: i }).split('\n');
      expect(lines.slice(-3)).toEqual(['Build: b', 'Browser: B', `Seed: ${i}`]);
    }
  });
});

describe('the report (R83)', () => {
  it('holds the error, the build id, the browser and the seed, and nothing else', () => {
    expect(reportText({ error: 'TypeError: x\n  at f', build: 'params-3.state-9', browser: 'Chrome 140.0', seed: 4242 })).toBe(
      'Error: TypeError: x\n  at f\nBuild: params-3.state-9\nBrowser: Chrome 140.0\nSeed: 4242',
    );
  });

  it('says when the seed is not known yet', () => {
    expect(reportText({ error: 'E', build: 'b', browser: 'B', seed: null })).toBe('Error: E\nBuild: b\nBrowser: B\nSeed: not known');
    expect(reportText({ error: 'E', build: 'b', browser: 'B', seed: 0 })).toBe('Error: E\nBuild: b\nBrowser: B\nSeed: 0');
  });
});

describe('which errors stop the game', () => {
  it('lets the browser’s ResizeObserver notice pass', () => {
    expect(isBenign('ResizeObserver loop completed with undelivered notifications.')).toBe(true);
    expect(isBenign('ResizeObserver loop limit exceeded')).toBe(true);
    expect(isBenign('TypeError: ResizeObserver loop')).toBe(false);
    expect(isBenign('Script error.')).toBe(false);
  });

  class Target {
    readonly listeners = new Map<string, ((event: Event) => void)[]>();
    addEventListener(type: string, listener: (event: Event) => void) {
      this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
    }
    removeEventListener(type: string, listener: (event: Event) => void) {
      this.listeners.set(type, (this.listeners.get(type) ?? []).filter((l) => l !== listener));
    }
    fire(type: string, event: unknown) {
      for (const l of this.listeners.get(type) ?? []) l(event as Event);
    }
  }

  it('stops the game on the first unhandled error or rejection only', () => {
    const target = new Target();
    const seen: unknown[] = [];
    watchUnhandled(target, (e) => seen.push(e));
    const boom = new Error('boom');
    target.fire('error', { message: 'Uncaught Error: boom', error: boom });
    target.fire('unhandledrejection', { reason: 'later' });
    target.fire('error', { message: 'again', error: new Error('again') });
    expect(seen).toEqual([boom]);
  });

  it('takes the reason of an unhandled rejection', () => {
    const target = new Target();
    const seen: unknown[] = [];
    watchUnhandled(target, (e) => seen.push(e));
    target.fire('unhandledrejection', { reason: 'refused' });
    expect(seen).toEqual(['refused']);
  });

  it('takes the message when the browser gives no error object', () => {
    const target = new Target();
    const seen: unknown[] = [];
    watchUnhandled(target, (e) => seen.push(e));
    target.fire('error', { message: 'Script error.', error: null });
    expect(seen).toEqual(['Script error.']);
  });

  it('ignores the ResizeObserver notice and goes on watching', () => {
    const target = new Target();
    const seen: unknown[] = [];
    watchUnhandled(target, (e) => seen.push(e));
    target.fire('error', { message: 'ResizeObserver loop completed with undelivered notifications.', error: null });
    expect(seen).toEqual([]);
    target.fire('error', { message: 'real', error: null });
    expect(seen).toEqual(['real']);
  });

  it('stops watching when disposed', () => {
    const target = new Target();
    const seen: unknown[] = [];
    const stop = watchUnhandled(target, (e) => seen.push(e));
    stop();
    target.fire('error', { message: 'x', error: null });
    target.fire('unhandledrejection', { reason: 'y' });
    expect(seen).toEqual([]);
  });
});

describe('only the game’s own errors stop it (F3)', () => {
  const PAGE = 'https://example.github.io/float/play/';
  const OWN = 'https://example.github.io/float/play/assets/index-abc123.js';
  const isOwn = ownScripts(PAGE);

  class Target {
    readonly listeners = new Map<string, ((event: Event) => void)[]>();
    addEventListener(type: string, listener: (event: Event) => void) {
      this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]);
    }
    removeEventListener(type: string, listener: (event: Event) => void) {
      this.listeners.set(type, (this.listeners.get(type) ?? []).filter((l) => l !== listener));
    }
    fire(type: string, event: unknown) {
      for (const l of this.listeners.get(type) ?? []) l(event as Event);
    }
  }
  const watch = () => {
    const target = new Target();
    const seen: unknown[] = [];
    watchUnhandled(target, (e) => seen.push(e), isOwn);
    return { target, seen };
  };
  const errorAt = (message: string, stack: string) => Object.assign(new Error(message), { stack: `Error: ${message}\n${stack}` });

  it('counts a script file served by the site as the game’s own, and nothing else', () => {
    expect(isOwn(OWN)).toBe(true);
    expect(isOwn('https://example.github.io/float/play/assets/scene-9f.js')).toBe(true);
    // Vite's development server serves the sources as modules.
    expect(isOwn('https://example.github.io/src/main.ts')).toBe(true);
    for (const foreign of [
      '',
      PAGE, // the page itself: the game has no inline script (the CSP forbids one), so this is injected
      'https://example.github.io/float/play/?x=1',
      'chrome-extension://abcdef/content.js',
      'safari-web-extension://1234/inject.js',
      'moz-extension://5678/cs.js',
      'user-script:3',
      'webkit-masked-url://hidden/',
      'https://platform.linkedin.com/in/tracker.js',
      'not a url',
    ])
      expect(isOwn(foreign), foreign).toBe(false);
  });

  it('stops the game on an error thrown in the game’s own script', () => {
    const { target, seen } = watch();
    const boom = new Error('boom');
    target.fire('error', { message: 'Uncaught Error: boom', error: boom, filename: OWN });
    expect(seen).toEqual([boom]);
  });

  it('plays on through an error from an in-app browser’s or an extension’s script, and goes on watching', () => {
    const { target, seen } = watch();
    target.fire('error', { message: 'Uncaught TypeError: x', error: new TypeError('x'), filename: 'chrome-extension://abc/content.js' });
    target.fire('error', { message: 'Script error.', error: null, filename: '' });
    target.fire('error', { message: 'Uncaught ReferenceError: webkit', error: errorAt('webkit', '  at user-script:2:10'), filename: PAGE });
    expect(seen).toEqual([]);
    const boom = new Error('ours');
    target.fire('error', { message: 'Uncaught Error: ours', error: boom, filename: OWN });
    expect(seen).toEqual([boom]);
  });

  it('stops the game when the browser names no file but the stack runs through the game’s script', () => {
    const { target, seen } = watch();
    const boom = errorAt('deep', `  at tick (${OWN}:1:2345)\n  at loop (${OWN}:1:999)`);
    target.fire('error', { message: 'Uncaught Error: deep', error: boom, filename: '' });
    expect(seen).toEqual([boom]);
  });

  it('stops the game on a rejection whose stack runs through the game’s script, as WebKit and Firefox write it too', () => {
    for (const stack of [`  at settle (${OWN}:1:2345)`, `settle@${OWN}:1:2345`]) {
      const { target, seen } = watch();
      const reason = errorAt('refused', stack);
      target.fire('unhandledrejection', { reason });
      expect(seen).toEqual([reason]);
    }
  });

  it('reads a stack frame whole when the site has a port, as a local server does', () => {
    const local = ownScripts('http://127.0.0.1:4173/off/play/');
    for (const stack of ['  at http://127.0.0.1:4173/off/play/assets/index-abc.js:1:16', 'settle@http://127.0.0.1:4173/off/play/assets/index-abc.js?v=2:3:7']) {
      const target = new Target();
      const seen: unknown[] = [];
      watchUnhandled(target, (e) => seen.push(e), local);
      const reason = errorAt('refused', stack);
      target.fire('unhandledrejection', { reason });
      expect(seen, stack).toEqual([reason]);
    }
  });

  it('plays on through a rejection from somewhere else, or one with no stack to say where it came from', () => {
    const { target, seen } = watch();
    target.fire('unhandledrejection', { reason: undefined });
    target.fire('unhandledrejection', { reason: 'refused' });
    target.fire('unhandledrejection', { reason: errorAt('ext', '  at run (chrome-extension://abc/bg.js:1:2)') });
    expect(seen).toEqual([]);
  });

  it('never throws while deciding, whatever was thrown', () => {
    const { target, seen } = watch();
    const hostile = new Proxy({}, { get: () => { throw new Error('getter'); } });
    expect(() => target.fire('unhandledrejection', { reason: hostile })).not.toThrow();
    expect(() => target.fire('error', { message: 'x', error: hostile, filename: '' })).not.toThrow();
    expect(seen).toEqual([]);
  });
});

describe('reloading into the last save', () => {
  function memory(): SessionStore & { readonly map: Map<string, string> } {
    const map = new Map<string, string>();
    return {
      map,
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => void map.set(k, v),
      removeItem: (k) => void map.delete(k),
    };
  }

  it('marks the reload once, and the mark is used up when read', () => {
    const session = memory();
    expect(takeResume(session)).toBe(false);
    expect(markResume(session)).toBe(true);
    expect(session.map.get(RESUME_KEY)).toBe('1');
    expect(takeResume(session)).toBe(true);
    expect(session.map.has(RESUME_KEY)).toBe(false);
    expect(takeResume(session)).toBe(false);
  });

  it('reads only its own mark', () => {
    const session = memory();
    session.setItem(RESUME_KEY, 'yes');
    expect(takeResume(session)).toBe(false);
    expect(session.map.has(RESUME_KEY)).toBe(false);
  });

  it('does without session storage, or with one that throws', () => {
    expect(markResume(null)).toBe(false);
    expect(takeResume(null)).toBe(false);
    const throwing: SessionStore = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
      removeItem: () => {
        throw new Error('denied');
      },
    };
    expect(markResume(throwing)).toBe(false);
    expect(takeResume(throwing)).toBe(false);
  });
});

describe('the browser name and version over a seeded sweep (R83)', () => {
  it('names a known browser or none, never the device or system, and stays fast on hostile input', () => {
    // Seed 7, 3000 user agents built from real tokens in random order and number.
    let s = 7;
    const r = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) / 2 ** 32;
    const tokens = ['Mozilla/5.0', '(iPhone; CPU iPhone OS 17_7 like Mac OS X)', '(Linux; Android 14; Pixel 7)', 'AppleWebKit/605.1.15', 'Chrome/131.0.1', 'CriOS/1.2', 'Safari/604.1', 'Version/15.0', 'Firefox/1', 'FxiOS/2', 'Edg/3', 'OPR/4', 'SamsungBrowser/5', '[LinkedInApp]', 'LinkedIn', 'Mobile/15E148', 'Windows NT 10.0', 'Gecko', '', 'Version/', 'Safari'];
    for (let i = 0; i < 3000; i++) {
      const ua = Array.from({ length: Math.floor(r() * 12) }, () => tokens[Math.floor(r() * tokens.length)]).join(' ');
      const out = browserOf(ua);
      expect(out).toMatch(/^(Edge|Opera|Samsung Internet|Firefox|Chrome|Safari|WebKit) [\d.]+( \(LinkedIn in-app browser\))?$|^Unknown browser$/);
      expect(out).not.toMatch(/iPhone|Android|Pixel|Windows|Linux|Mac/);
    }
    const started = performance.now();
    for (const ua of [`Version/1${' '.repeat(600)}Safari/`, `Version/1.${'1'.repeat(5000)}`, `AppleWebKit/${'9'.repeat(100_000)}`, 'Version/1 '.repeat(10_000)]) browserOf(ua);
    expect(performance.now() - started).toBeLessThan(50);
  });
});
