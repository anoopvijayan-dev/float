// Command dispatch (R21). The shell holds the current state, sends commands and time to the core,
// and tells listeners what happened. A UI control makes its command once, when it is drawn, and
// sends that same command on every press, so a double tap carries one id and applies once.

import type { Params } from '../params/params.ts';
import { applyCommand, tick, type Command, type CommandPayloads, type CommandType, type SimEvent, type StepResult } from '../sim/core.ts';
import type { GameState } from '../sim/state.ts';

export type Listener = (state: GameState, events: readonly SimEvent[]) => void;

export interface Store {
  readonly state: GameState;
  dispatch(command: Command): readonly SimEvent[];
  advance(ms: number): readonly SimEvent[];
  /** Puts `next` in place of the current state: a new game, or a rewind (R40). */
  replace(next: GameState): void;
  subscribe(listener: Listener): () => void;
}

export function createStore(initial: GameState, params: Params): Store {
  let state = initial;
  const listeners = new Set<Listener>();
  const settle = (result: StepResult): readonly SimEvent[] => {
    const changed = result.state !== state;
    state = result.state;
    if (changed || result.events.length > 0) for (const listener of listeners) listener(state, result.events);
    return result.events;
  };
  return {
    get state() {
      return state;
    },
    dispatch: (command) => settle(applyCommand(state, command, params)),
    advance: (ms) => settle(tick(state, ms, params)),
    replace: (next) => void settle({ state: next, events: [] }),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/** Makes command ids that are unique within this session: `<session>-<n>`. */
export function createCommandFactory(session: string): <T extends CommandType>(type: T, payload: CommandPayloads[T]) => Command {
  if (!/^[a-z0-9]{1,16}$/.test(session)) throw new RangeError('session must be 1 to 16 lowercase letters or digits');
  let next = 1;
  return (type, payload) => ({ id: `${session}-${next++}`, type, payload }) as Command;
}
