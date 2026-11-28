// The core boundary: commands (each with an id, a type and a payload) and elapsed time go in; new
// state and domain events come out. The core never reads the DOM, the wall clock, storage or
// Math.random, and it never changes the state it is given, so the same seed and the same inputs
// always give the same game (R20) and a repeated command id changes nothing (R21).

import type { Params } from '../params/params.ts';
import { advanceClock, type ClockEvent } from './clock.ts';
import { createInitialState, type GameState } from './state.ts';

export const MAX_COMMAND_ID_LENGTH = 64;
export const MAX_COMPANY_NAME_LENGTH = 40;

export type CommandPayloads = {
  setCompanyName: { readonly name: string };
};

export type CommandType = keyof CommandPayloads;

export type Command = {
  [T in CommandType]: { readonly id: string; readonly type: T; readonly payload: CommandPayloads[T] };
}[CommandType];

export type SimEvent =
  | ClockEvent
  | { readonly type: 'commandApplied'; readonly id: string; readonly commandType: CommandType }
  | { readonly type: 'commandIgnored'; readonly id: string; readonly reason: 'already applied' }
  | { readonly type: 'commandRejected'; readonly id: string; readonly reason: string }
  | { readonly type: 'companyNamed'; readonly name: string };

export interface StepResult {
  readonly state: GameState;
  readonly events: readonly SimEvent[];
}

export type Input = { readonly kind: 'tick'; readonly ms: number } | { readonly kind: 'command'; readonly command: Command };

class Rejection extends Error {}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

// Each handler returns the changed state and its events, or throws a Rejection.
type Handler<T extends CommandType> = (state: GameState, payload: CommandPayloads[T], params: Params) => StepResult;

function hasControlChar(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) return true;
  }
  return false;
}

const handlers: { [T in CommandType]: Handler<T> } = {
  setCompanyName(state, payload) {
    if (!isPlainObject(payload) || typeof payload.name !== 'string') throw new Rejection('name must be text');
    const name = payload.name.trim();
    if (name.length > MAX_COMPANY_NAME_LENGTH) throw new Rejection(`name must be at most ${MAX_COMPANY_NAME_LENGTH} characters`);
    if (hasControlChar(name)) throw new Rejection('name must not contain control characters');
    return { state: { ...state, companyName: name }, events: [{ type: 'companyNamed', name }] };
  },
};

/** Applies one player command. A command whose id was already applied returns the same state. */
export function applyCommand(state: GameState, command: Command, params: Params): StepResult {
  const raw: unknown = command;
  if (!isPlainObject(raw) || typeof raw.id !== 'string' || raw.id === '' || raw.id.length > MAX_COMMAND_ID_LENGTH) {
    const id = isPlainObject(raw) && typeof raw.id === 'string' ? raw.id : '';
    return { state, events: [{ type: 'commandRejected', id, reason: `command id must be 1 to ${MAX_COMMAND_ID_LENGTH} characters` }] };
  }
  const { id } = raw;
  if (state.appliedCommandIds.includes(id)) return { state, events: [{ type: 'commandIgnored', id, reason: 'already applied' }] };
  if (typeof raw.type !== 'string' || !Object.hasOwn(handlers, raw.type)) {
    return { state, events: [{ type: 'commandRejected', id, reason: `unknown command type ${JSON.stringify(raw.type)}` }] };
  }
  const handler = handlers[command.type] as Handler<CommandType>;
  let result: StepResult;
  try {
    result = handler(state, command.payload, params);
  } catch (e) {
    if (e instanceof Rejection) return { state, events: [{ type: 'commandRejected', id, reason: e.message }] };
    throw e;
  }
  return {
    state: { ...result.state, appliedCommandIds: [...state.appliedCommandIds, id] },
    events: [{ type: 'commandApplied', id, commandType: command.type }, ...result.events],
  };
}

/** Moves game time on by `ms` real milliseconds of play. */
export function tick(state: GameState, ms: number, params: Params): StepResult {
  const { clock, events } = advanceClock(state.clock, ms, params.clock);
  if (clock === state.clock) return { state, events };
  return { state: { ...state, clock }, events };
}

export function step(state: GameState, input: Input, params: Params): StepResult {
  return input.kind === 'tick' ? tick(state, input.ms, params) : applyCommand(state, input.command, params);
}

/** Plays a new game from `seed` through `inputs`. Used by tests and error reports, not by saves. */
export function replay(seed: number, inputs: readonly Input[], params: Params): GameState {
  let state = createInitialState(seed, params);
  for (const input of inputs) state = step(state, input, params).state;
  return state;
}
