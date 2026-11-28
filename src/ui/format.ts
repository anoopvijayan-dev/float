// UK English display formats (R13): pounds sterling with pence, and game time as day and 24-hour clock.

import type { Pence } from '../sim/money.ts';

/** 124000 → "£1,240.00"; −1250 → "−£12.50". Works on the whole pence, never on a float of pounds. */
export function formatMoney(pence: Pence): string {
  if (!Number.isSafeInteger(pence)) throw new RangeError(`not whole pence: ${pence}`);
  const negative = pence < 0;
  const digits = String(Math.abs(pence)).padStart(3, '0');
  const pounds = digits.slice(0, -2).replace(/\B(?=(\d{3})+$)/g, ',');
  return `${negative ? '−' : ''}£${pounds}.${digits.slice(-2)}`;
}

/** 1012 → "16:52". */
export function formatClockTime(minuteOfDay: number): string {
  const hours = Math.floor(minuteOfDay / 60);
  const minutes = minuteOfDay % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/** Day 6 at 1012 → "Day 6 · 16:52". */
export function formatGameTime(day: number, minuteOfDay: number): string {
  return `Day ${day} · ${formatClockTime(minuteOfDay)}`;
}
