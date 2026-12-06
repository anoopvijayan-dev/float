import { cpSync } from 'node:fs';
import { buildSite } from './old/scripts/build.ts';
import { DEFAULT_FLAGS } from './old/src/params/flags.ts';
const docs = process.argv[2];
cpSync('./old/docs', docs, { recursive: true, filter: (src) => !/[\\/]docs[\\/](play|holding|assets)([\\/]|$)/.test(src) });
await buildSite({ docsDir: docs, flags: { ...DEFAULT_FLAGS, launch: false }, logLevel: 'silent' });
console.log('built old');
