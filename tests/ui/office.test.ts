// The office move on the desk (R56): the prompt at the growth milestone and the station list's line
// for the office. Exact text for each state; the DOM is driven in tests/e2e/office.spec.ts.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import type { OfficeState } from '../../src/sim/staff/milestone.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { officeListText, officePromptText } from '../../src/ui/office.ts';
import { member } from '../sim/bank.fixtures.ts';

const at = { day: 4, minute: 600 };
const withOffice = (office: OfficeState | undefined, hires = 3): GameState => {
  const s = createInitialState(1, PARAMS);
  const members = Array.from({ length: hires }, (_, i) => member({ id: `staff-${i + 1}` }));
  return { ...s, office, staff: { ...s.staff, members } };
};

describe('the office prompt (R56)', () => {
  it('counts the hires made, those let go included', () => {
    expect(officePromptText(withOffice(undefined, 3))).toBe('3 hires in, your team has outgrown the garage. In the office everyone gets a desk: walk up to anyone to see their queue, rules and recent decisions.');
    const s = withOffice(undefined, 2);
    expect(officePromptText({ ...s, staff: { ...s.staff, former: [member({ id: 'staff-9' })] } }).startsWith('3 hires in,')).toBe(true);
  });
});

describe('the station list’s office line (R56)', () => {
  it('says nothing until the move is offered, or with the build’s flag off', () => {
    expect(officeListText(withOffice(undefined))).toBeNull();
    expect(officeListText(withOffice({ enabled: true, offered: null, prompt: false, moved: null }))).toBeNull();
    expect(officeListText(withOffice({ enabled: false, offered: at, prompt: false, moved: null }))).toBeNull();
    expect(officeListText(withOffice({ enabled: false, offered: at, prompt: false, moved: at }))).toBeNull();
  });

  it('offers the move once offered, and says where the company is once moved', () => {
    expect(officeListText(withOffice({ enabled: true, offered: at, prompt: true, moved: null }))).toBe('Your team has outgrown the garage: a desk for everyone, and walk up to anyone to see their work.');
    expect(officeListText(withOffice({ enabled: true, offered: at, prompt: false, moved: at }))).toBe('You are in the office: walk up to anyone to see their queue, rules and recent decisions.');
  });
});
