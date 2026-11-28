// The line over the 3D view says what the player can do from where they stand (R5, R7, R8).
import { describe, expect, it } from 'vitest';
import { promptText } from '../../src/ui/overlay.ts';

describe('the 3D prompt', () => {
  const free = { locked: false, inView: null, hasWork: false, panel: null };

  it('asks for a click to look around while the pointer is free, and names the other ways to move', () => {
    expect(promptText(free)).toBe('Click the view to look around. Walk with WASD or the arrow keys, or press 1 to 4 to go to a station.');
  });

  it('says how to walk and look, and that Esc pauses, once the pointer is captured', () => {
    expect(promptText({ ...free, locked: true })).toBe('Walk with WASD or the arrow keys and look with the mouse. Esc pauses.');
  });

  it('offers the station in view, captured or not, or says it has no work yet', () => {
    expect(promptText({ ...free, inView: 'Disputes', hasWork: true })).toBe('Disputes: press E or click to open it.');
    expect(promptText({ ...free, locked: true, inView: 'Disputes', hasWork: true })).toBe('Disputes: press E or click to open it.');
    expect(promptText({ ...free, inView: 'Merchant applications', hasWork: false })).toBe('Merchant applications: no work here yet.');
  });

  it('says keys belong to the open panel, whatever is in view', () => {
    const text = 'Settlement is open: keys are its shortcuts. Close it, or click the view, to walk again.';
    expect(promptText({ ...free, panel: 'Settlement' })).toBe(text);
    expect(promptText({ locked: true, inView: 'Disputes', hasWork: true, panel: 'Settlement' })).toBe(text);
  });
});
