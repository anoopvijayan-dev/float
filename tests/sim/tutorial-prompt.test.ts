// The tutorial card's content (R61): what it says for each prompt, the step it counts, and its
// buttons' words. The DOM is driven in tutorial.e2e.ts.
import { describe, expect, it } from 'vitest';
import { PARAMS } from '../../src/params/params.ts';
import { createInitialState, type GameState } from '../../src/sim/state.ts';
import { PROMPTS, TUTORIAL_START, type TutorialPrompt } from '../../src/sim/tutorial.ts';
import { promptModel } from '../../src/ui/tutorial.ts';

const showing = (prompt: TutorialPrompt | null, active = true): GameState => ({
  ...createInitialState(1, PARAMS),
  tutorial: { ...TUTORIAL_START, active, prompt },
});

describe('the tutorial card', () => {
  it('opens a new game on the welcome, with a button to start the tutorial', () => {
    expect(promptModel(createInitialState(1, PARAMS, { tutorial: true }))).toEqual({
      prompt: 'welcome',
      heading: 'Your first day',
      kicker: 'Tutorial',
      body: PROMPTS.welcome.body,
      closeLabel: 'Start the tutorial',
      station: null,
    });
  });

  it('counts each job’s step and offers to show its station', () => {
    expect(promptModel(showing('reviewPayment'))).toEqual({
      prompt: 'reviewPayment',
      heading: 'Review a payment',
      kicker: 'Tutorial · step 1 of 3',
      body: PROMPTS.reviewPayment.body,
      closeLabel: 'Show me',
      station: 'authorisation',
    });
    expect(promptModel(showing('respondChargeback'))).toMatchObject({ kicker: 'Tutorial · step 2 of 3', heading: 'Respond to a chargeback', closeLabel: 'Show me', station: 'disputes' });
    expect(promptModel(showing('runSettlement'))).toMatchObject({ kicker: 'Tutorial · step 3 of 3', heading: 'Run settlement', closeLabel: 'Show me', station: 'settlement' });
  });

  it('shows nothing when no prompt shows, the tutorial is off, or it was skipped', () => {
    expect(promptModel(showing(null))).toBeNull();
    expect(promptModel(showing('reviewPayment', false))).toBeNull();
    expect(promptModel(createInitialState(1, PARAMS))).toBeNull();
  });

  it('shows nothing once the run has ended, when no command could close the prompt', () => {
    const s = showing('reviewPayment');
    const ended = { ...s, bank: { ...s.bank, runEnd: { day: 1 } as unknown as GameState['bank']['runEnd'] } };
    expect(promptModel(ended)).toBeNull();
  });
});
