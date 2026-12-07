import { build } from 'rolldown';
const out = await build({ input: process.argv[2], write: false, output: { format: 'iife', name: 'T26' }, cwd: process.cwd() });
console.log(out.output[0].code.length);
