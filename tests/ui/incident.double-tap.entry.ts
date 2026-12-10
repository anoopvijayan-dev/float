// The incidents panel and the core on their own, bundled into a blank page by
// incident.double-tap.e2e.ts, so the game itself carries no test hook (R78).
export { createIncidentsPanel } from '../../src/ui/incident.ts';
export { applyCommand } from '../../src/sim/core.ts';
export { PARAMS } from '../../src/params/params.ts';
export { DOUBLE_TAP_MS, DOUBLE_TAP_SLOP_PX } from '../../src/ui/incident.ts';
