// Shared by vite.config.ts and scripts/build.ts (kept apart so neither imports the other).

/** The site's content security policy (R77): own origin only, no inline scripts or styles, no eval. */
export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

/** Marks a page as the built game, so the build can tell it from the holding page. */
export const GAME_MARKER = '<meta name="generator" content="float-game">';
