import { defineConfig, type InlineConfig, type LogLevel, type Plugin } from 'vite';
import { CSP, GAME_MARKER } from './scripts/csp.ts';
import { DEFAULT_FLAGS, type Flags } from './src/params/flags.ts';

const ROOT = import.meta.dirname;

/** Adds the CSP (right after the charset), the build marker and, before launch, noindex (R77, R80). */
function sitePolicy(flags: Flags): Plugin {
  const metas = [
    `<meta http-equiv="Content-Security-Policy" content="${CSP}">`,
    GAME_MARKER,
    ...(flags.launch ? [] : ['<meta name="robots" content="noindex, nofollow">']),
  ];
  return {
    name: 'float-site-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        const charset = /<meta\s+charset=[^>]*>/i.exec(html);
        if (charset === null) throw new Error('index.html needs <meta charset> first in <head>');
        const at = charset.index + charset[0].length;
        return `${html.slice(0, at)}\n${metas.join('\n')}${html.slice(at)}`;
      },
    },
  };
}

export function createViteConfig(options: { flags: Flags; outDir?: string; logLevel?: LogLevel }): InlineConfig {
  return {
    configFile: false,
    root: ROOT,
    // Relative URLs, so the same build works at /play/ and at the root.
    base: './',
    publicDir: false,
    logLevel: options.logLevel,
    define: { __FLOAT_FLAGS__: JSON.stringify(options.flags) },
    plugins: [sitePolicy(options.flags)],
    build: {
      outDir: options.outDir ?? 'docs/play',
      emptyOutDir: true,
      // No data: URIs: the CSP allows images from the site's own origin only.
      assetsInlineLimit: 0,
      target: 'es2022',
    },
  };
}

// `vite` (the dev server) uses this; production builds go through scripts/build.ts.
export default defineConfig(createViteConfig({ flags: DEFAULT_FLAGS }));
