// Build-time flags (R80, R81). The values here are what a plain `npm run build` uses; the launch
// commit flips `launch` to true. A build can override any flag with FLOAT_FLAG_<NAME>=on|off.
// The core path (payment review, chargebacks, reserves, settlement, hiring with rules, staff
// mistakes, sponsor bank review) has no flag and cannot be switched off.

/** Systems that can be switched off by build configuration, keeping the game playable (R81). */
export const NON_CORE_SYSTEMS = ['onboarding', 'reconciliationBreaks', 'preArbitration', 'officeMove', 'sound'] as const;

export type NonCoreSystem = (typeof NON_CORE_SYSTEMS)[number];

export const FLAG_NAMES = ['launch', ...NON_CORE_SYSTEMS] as const;

export type FlagName = (typeof FLAG_NAMES)[number];

export type Flags = { readonly [K in FlagName]: boolean };

export const DEFAULT_FLAGS: Flags = Object.freeze({
  // On since the launch commit: the game takes the root and the holding page is kept at /holding/.
  // Rolling back is the revert of that commit: the root serves the holding page again (design: Rollout and flag).
  launch: true,
  onboarding: true,
  reconciliationBreaks: true,
  preArbitration: true,
  officeMove: true,
  sound: true,
});

export const FLAG_ENV_PREFIX = 'FLOAT_FLAG_';

/** `reconciliationBreaks` → `FLOAT_FLAG_RECONCILIATION_BREAKS`. */
export function envNameFor(name: FlagName): string {
  return FLAG_ENV_PREFIX + name.replace(/[A-Z]/g, (c) => `_${c}`).toUpperCase();
}

export function parseFlagValue(envName: string, raw: string): boolean {
  const value = raw.trim().toLowerCase();
  if (value === 'on' || value === 'true' || value === '1') return true;
  if (value === 'off' || value === 'false' || value === '0') return false;
  throw new Error(`${envName} must be on or off (got ${JSON.stringify(raw)})`);
}

/** Applies FLOAT_FLAG_* overrides from `env` to `base`. Unknown flag names are refused. */
export function resolveFlags(env: Readonly<Record<string, string | undefined>>, base: Flags = DEFAULT_FLAGS): Flags {
  const byEnvName = new Map(FLAG_NAMES.map((name) => [envNameFor(name), name] as const));
  const resolved: Record<FlagName, boolean> = { ...base };
  for (const [key, raw] of Object.entries(env)) {
    if (!key.startsWith(FLAG_ENV_PREFIX) || raw === undefined) continue;
    const name = byEnvName.get(key);
    if (name === undefined) {
      throw new Error(`Unknown flag ${key}. Known flags: ${[...byEnvName.keys()].join(', ')}. The core path has no flag.`);
    }
    resolved[name] = parseFlagValue(key, raw);
  }
  return Object.freeze(resolved);
}

// Replaced at build time with the resolved flags (see vite.config.ts).
declare const __FLOAT_FLAGS__: Flags | undefined;

/** The flags this build was made with. */
export const flags: Flags = typeof __FLOAT_FLAGS__ === 'undefined' ? DEFAULT_FLAGS : __FLOAT_FLAGS__;
