// A small schema kit for checking untrusted data read from a save (R67). Each schema checks a value
// that came from JSON.parse and says where and why it is wrong, or null when it is right. Objects
// must be plain, must hold exactly the keys their schema names (unknown keys are refused, and a
// prototype key such as `__proto__` is refused by name), and arrays must be plain arrays. Every
// schema carries the TypeScript type it accepts, so the game state's schema is checked against the
// GameState type at compile time (see state.ts): a field added to the state and not to the schema
// fails the typecheck, not a player's load.

/** Checks `value`, found at `path`: null when it is right, else what is wrong with it. */
export type Check = (value: unknown, path: string) => string | null;

export interface Schema<T> {
  readonly check: Check;
  /** The type this schema accepts; never set at run time. */
  readonly type?: T;
}

export type Infer<S> = S extends Schema<infer T> ? T : never;

/** Keys that would reach an object's prototype if the data were ever merged into another object. */
export const PROTOTYPE_KEYS: ReadonlySet<string> = new Set(['__proto__', 'constructor', 'prototype']);

const schema = <T>(check: Check): Schema<T> => ({ check });

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** A whole number from `min` to `max` (safe integers only: amounts are whole pence, R18). */
export function int(min = Number.MIN_SAFE_INTEGER, max = Number.MAX_SAFE_INTEGER): Schema<number> {
  return schema((v, path) => {
    if (!Number.isSafeInteger(v)) return `${path}: expected a whole number`;
    const n = v as number;
    return n < min || n > max ? `${path}: expected a whole number from ${min} to ${max}` : null;
  });
}

/** Any finite number. */
export const finite: Schema<number> = schema((v, path) => (typeof v === 'number' && Number.isFinite(v) ? null : `${path}: expected a number`));

export const bool: Schema<boolean> = schema((v, path) => (typeof v === 'boolean' ? null : `${path}: expected true or false`));

/** Text of at most `max` characters. */
export function str(max: number): Schema<string> {
  return schema((v, path) => {
    if (typeof v !== 'string') return `${path}: expected text`;
    return v.length > max ? `${path}: text longer than ${max} characters` : null;
  });
}

/** Text that matches `pattern` in full, typed as `T` (for template literal types such as `staff-${number}`). */
export function pattern<T extends string>(re: RegExp, max = 200): Schema<T> {
  return schema((v, path) => {
    if (typeof v !== 'string' || v.length > max || !re.test(v)) return `${path}: expected text matching ${String(re)}`;
    return null;
  });
}

/** One of the given values. */
export function lit<const V extends readonly (string | number | boolean | null)[]>(...values: V): Schema<V[number]> {
  return schema((v, path) => (values.includes(v as V[number]) ? null : `${path}: expected one of ${values.map((x) => JSON.stringify(x)).join(', ')}`));
}

export function nullable<T>(s: Schema<T>): Schema<T | null> {
  return schema((v, path) => (v === null ? null : s.check(v, path)));
}

/** Either schema; the first that accepts wins. */
export function either<A, B>(a: Schema<A>, b: Schema<B>): Schema<A | B> {
  return schema((v, path) => {
    const first = a.check(v, path);
    if (first === null) return null;
    return b.check(v, path) === null ? null : first;
  });
}

function plainArray(v: unknown, path: string): string | null {
  if (!Array.isArray(v) || Object.getPrototypeOf(v) !== Array.prototype) return `${path}: expected a list`;
  // A list from JSON holds only its items; anything else is not from a save this game wrote.
  return Reflect.ownKeys(v).length === v.length + 1 ? null : `${path}: a list with extra keys`;
}

export function arr<T>(item: Schema<T>, max = Number.MAX_SAFE_INTEGER): Schema<readonly T[]> {
  return schema((v, path) => {
    const bad = plainArray(v, path);
    if (bad !== null) return bad;
    const list = v as unknown[];
    if (list.length > max) return `${path}: more than ${max} items`;
    for (let i = 0; i < list.length; i++) {
      const wrong = item.check(list[i], `${path}[${i}]`);
      if (wrong !== null) return wrong;
    }
    return null;
  });
}

export function tuple<const S extends readonly Schema<unknown>[]>(...items: S): Schema<{ readonly [K in keyof S]: Infer<S[K]> }> {
  return schema((v, path) => {
    const bad = plainArray(v, path);
    if (bad !== null) return bad;
    const list = v as unknown[];
    if (list.length !== items.length) return `${path}: expected ${items.length} items`;
    for (let i = 0; i < items.length; i++) {
      const wrong = items[i].check(list[i], `${path}[${i}]`);
      if (wrong !== null) return wrong;
    }
    return null;
  });
}

/** Marks an object's key as one that may be absent. */
export interface Optional<T> {
  readonly optional: Schema<T>;
}
export const optional = <T>(s: Schema<T>): Optional<T> => ({ optional: s });

export type Shape = { readonly [key: string]: Schema<unknown> | Optional<unknown> };

type OptionalKeys<S extends Shape> = { [K in keyof S]: S[K] extends Optional<unknown> ? K : never }[keyof S];
type RequiredKeys<S extends Shape> = Exclude<keyof S, OptionalKeys<S>>;
type Simplify<T> = { [K in keyof T]: T[K] } & {};
export type InferShape<S extends Shape> = Simplify<
  { readonly [K in RequiredKeys<S>]: Infer<S[K]> } & { readonly [K in OptionalKeys<S>]?: S[K] extends Optional<infer T> ? T : never }
>;

/** First key of a plain object that is not a string key the shape names, or a prototype key. */
function strayKey(value: Record<string, unknown>, shape: Shape): string | null {
  for (const key of Reflect.ownKeys(value)) {
    if (typeof key !== 'string') return '(a symbol)';
    if (PROTOTYPE_KEYS.has(key) || !Object.hasOwn(shape, key)) return key;
  }
  return null;
}

/** A plain object with exactly the shape's keys (less any optional ones that are absent). */
export function obj<const S extends Shape>(shape: S): Schema<InferShape<S>> {
  const entries = Object.entries(shape);
  return schema((v, path) => {
    if (!isPlainObject(v)) return `${path}: expected an object`;
    const stray = strayKey(v, shape);
    if (stray !== null) return PROTOTYPE_KEYS.has(stray) ? `${path}: prototype key ${stray}` : `${path}: unknown key ${JSON.stringify(stray)}`;
    for (const [key, field] of entries) {
      const at = `${path}.${key}`;
      if ('optional' in field) {
        if (Object.hasOwn(v, key)) {
          const wrong = field.optional.check(v[key], at);
          if (wrong !== null) return wrong;
        }
        continue;
      }
      if (!Object.hasOwn(v, key)) return `${at}: missing`;
      const wrong = field.check(v[key], at);
      if (wrong !== null) return wrong;
    }
    return null;
  });
}

/** An object with exactly the given keys, each holding a value of one schema (a mapped type such as `{ [R in Reason]: Pence }`). */
export function keyed<const K extends string, T>(keys: readonly K[], value: Schema<T>): Schema<{ readonly [P in K]: T }> {
  const shape: Record<string, Schema<unknown>> = {};
  for (const key of keys) shape[key] = value;
  return obj(shape) as unknown as Schema<{ readonly [P in K]: T }>;
}

/**
 * A union told apart by the `tag` key: each variant is an object schema whose `tag` field is a
 * single literal. A value with any other tag is refused.
 */
export function tagged<const V extends { readonly [value: string]: Schema<unknown> }>(tag: string, variants: V): Schema<Infer<V[keyof V]>> {
  return schema((v, path) => {
    if (!isPlainObject(v)) return `${path}: expected an object`;
    const which = v[tag];
    if (typeof which !== 'string' || !Object.hasOwn(variants, which)) return `${path}.${tag}: expected one of ${Object.keys(variants).join(', ')}`;
    return variants[which].check(v, path);
  });
}

/** `s`, and then `test` on the value it accepted: what else must hold. */
export function refine<T>(s: Schema<T>, test: (value: T, path: string) => string | null): Schema<T> {
  return schema((v, path) => s.check(v, path) ?? test(v as T, path));
}

/** True when A and B are each assignable to the other: used to pin a schema to the type it stands for. */
export type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
