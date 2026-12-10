import { readFileSync } from 'node:fs';
import { readSave } from '../old/src/save/serialise.ts';
const { day1, day2 } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
for (const [k, raw] of [['day1', day1], ['day2', day2]]) { const r = readSave(raw); console.log(k, r.ok ? 'ok' : `refused: ${r.reason}`); }
