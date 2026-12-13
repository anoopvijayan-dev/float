// The error boundary (R83). An unhandled error or promise rejection in the game's own scripts stops
// the game, and the shell shows the crash recovery screen (ui/crash.ts) in place of play. Errors
// from scripts that are not the game's, such as those an in-app browser or an extension injects into
// the page, are let pass, so they never end a game the player cannot reload (F3). The screen
// offers an error report to copy, which holds only the error, the build id, the browser's name and
// version, and the seed: no user agent, no game state, no company name. Nothing is sent anywhere.
// Reloading from the last save is a page reload with a one-shot mark in this tab's session storage,
// so the fresh page goes straight into the saved game rather than stopping at the title screen.

/** The most characters of an error the report holds. */
export const MAX_ERROR_LENGTH = 2000;
/** The most stack frames the report holds. */
export const MAX_STACK_LINES = 8;
/** The most characters of a user agent read for the browser's name and version. */
const MAX_USER_AGENT = 512;

/** Session storage, as far as the resume mark needs it. */
export interface SessionStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** The session storage key that makes the next page load continue the last save. */
export const RESUME_KEY = 'float.founder.resume';

const cut = (text: string): string => (text.length > MAX_ERROR_LENGTH ? `${text.slice(0, MAX_ERROR_LENGTH - 1)}…` : text);

function words(value: unknown): string {
  try {
    return String(value);
  } catch {
    return '';
  }
}

/** A property of a thrown value, or undefined when reading it throws (a getter or a Proxy). */
function read(value: object, key: 'name' | 'message' | 'stack'): unknown {
  try {
    return (value as Record<string, unknown>)[key];
  } catch {
    return undefined;
  }
}

/**
 * The error as the report gives it: "Name: message", then up to MAX_STACK_LINES stack frames. It
 * never throws, whatever was thrown: it runs inside the error boundary, where a throw would leave
 * the game stopped with no recovery screen.
 */
export function errorText(error: unknown): string {
  const message = typeof error === 'object' && error !== null ? read(error, 'message') : undefined;
  if (typeof error === 'object' && error !== null && typeof message === 'string') {
    const name = read(error, 'name');
    const stack = read(error, 'stack');
    const head = typeof name === 'string' && name !== '' ? (message === '' ? name : `${name}: ${message}`) : message;
    const frames = (typeof stack === 'string' ? stack.split('\n') : [])
      .map((line) => line.trim())
      // V8 starts its stack with the name and message again.
      .filter((line, i) => line !== '' && !(i === 0 && line === head))
      .slice(0, MAX_STACK_LINES);
    return cut([head, ...frames.map((f) => `  ${f}`)].join('\n'));
  }
  const text = words(error);
  return text === '' ? 'Unknown error' : cut(text);
}

// The first that matches names the browser. Browsers built on Chrome or Safari carry those names
// too, so they come first; a WebKit view with no Safari version (an iOS in-app browser) comes last.
const BROWSERS: readonly (readonly [string, RegExp])[] = [
  ['Edge', /\bEdg(?:e|A|iOS)?\/([\d.]+)/],
  ['Opera', /\bOPR\/([\d.]+)/],
  ['Samsung Internet', /\bSamsungBrowser\/([\d.]+)/],
  ['Firefox', /\b(?:Firefox|FxiOS)\/([\d.]+)/],
  ['Chrome', /\b(?:Headless)?(?:Chrome|CriOS)\/([\d.]+)/],
  ['Safari', /\bVersion\/([\d.]+)[^]*\bSafari\//],
  ['WebKit', /\bAppleWebKit\/([\d.]+)/],
];

/** The browser's name and version from its user agent, e.g. "Safari 15.0 (LinkedIn in-app browser)". */
export function browserOf(userAgent: string): string {
  const ua = userAgent.slice(0, MAX_USER_AGENT);
  for (const [name, pattern] of BROWSERS) {
    const match = pattern.exec(ua);
    if (match === null) continue;
    const inApp = /\bLinkedIn(?:App)?\b/.test(ua) ? ' (LinkedIn in-app browser)' : '';
    return `${name} ${match[1]}${inApp}`;
  }
  return 'Unknown browser';
}

export interface ErrorReport {
  readonly error: string;
  readonly build: string;
  readonly browser: string;
  /** Null when the error came before the game's seed was drawn. */
  readonly seed: number | null;
}

/** The report's text: the four things it holds, one to a line, and nothing else. */
export function reportText(report: ErrorReport): string {
  return [`Error: ${report.error}`, `Build: ${report.build}`, `Browser: ${report.browser}`, `Seed: ${report.seed ?? 'not known'}`].join('\n');
}

/** Browsers raise this when a resize observer's work runs into the next frame; nothing has failed. */
export function isBenign(message: string): boolean {
  return message.startsWith('ResizeObserver loop');
}

/** Where unhandled errors and rejections are announced: the window. */
export interface ErrorSource {
  addEventListener(type: string, listener: (event: Event) => void): void;
  removeEventListener(type: string, listener: (event: Event) => void): void;
}

/** A script's address in a stack frame, as V8 ("at f (url:1:2)"), WebKit and Firefox ("f@url:1:2") write it. */
const FRAME_URL = /([a-z][\w+.-]*:\/\/[^\s()@]+):\d+:\d+/gi;
const SCRIPT_PATH = /\.(?:m?js|tsx?)$/;

/**
 * Whether a script address is the game's own: a script file served by the same site as the page.
 * The page itself is not: the game has no inline script (its CSP forbids one), so a script the
 * browser places in the page is injected by an in-app browser or an extension (F3).
 */
export function ownScripts(pageHref: string): (url: string) => boolean {
  let origin: string;
  try {
    origin = new URL(pageHref).origin;
  } catch {
    return () => false;
  }
  return (url) => {
    try {
      const u = new URL(url);
      return u.origin === origin && SCRIPT_PATH.test(u.pathname);
    } catch {
      return false;
    }
  };
}

/** Whether any frame of a thrown value's stack runs through one of the game's own scripts. Never throws. */
function stackIsOwn(error: unknown, isOwn: (url: string) => boolean): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const stack = read(error, 'stack');
  if (typeof stack !== 'string') return false;
  for (const match of stack.matchAll(FRAME_URL)) if (isOwn(match[1])) return true;
  return false;
}

/**
 * Calls `onCrash` with the first unhandled error or rejection, then with nothing more. Given
 * `isOwn`, only an error raised in, or a rejection whose stack runs through, one of the game's own
 * scripts counts; any other is let pass and watching goes on (F3). Returns a function that stops watching.
 */
export function watchUnhandled(target: ErrorSource, onCrash: (error: unknown) => void, isOwn?: (url: string) => boolean): () => void {
  let crashed = false;
  const crash = (error: unknown) => {
    if (crashed) return;
    crashed = true;
    onCrash(error);
  };
  // An ErrorEvent and a PromiseRejectionEvent, read as plain records.
  const onError = (event: Event) => {
    const { message, error, filename } = event as unknown as { readonly message?: unknown; readonly error?: unknown; readonly filename?: unknown };
    const text = typeof message === 'string' ? message : '';
    if (isBenign(text)) return;
    if (isOwn !== undefined && !(typeof filename === 'string' && isOwn(filename)) && !stackIsOwn(error, isOwn)) return;
    crash(error ?? text);
  };
  const onRejection = (event: Event) => {
    const { reason } = event as unknown as { readonly reason?: unknown };
    if (isOwn !== undefined && !stackIsOwn(reason, isOwn)) return;
    crash(reason);
  };
  target.addEventListener('error', onError);
  target.addEventListener('unhandledrejection', onRejection);
  return () => {
    target.removeEventListener('error', onError);
    target.removeEventListener('unhandledrejection', onRejection);
  };
}

/** Marks the next page load in this tab to continue the last save. False when it cannot be marked. */
export function markResume(session: SessionStore | null): boolean {
  if (session === null) return false;
  try {
    session.setItem(RESUME_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

/** Whether this page load was marked to continue the last save. The mark is used up. */
export function takeResume(session: SessionStore | null): boolean {
  if (session === null) return false;
  try {
    const marked = session.getItem(RESUME_KEY) === '1';
    session.removeItem(RESUME_KEY);
    return marked;
  } catch {
    return false;
  }
}
