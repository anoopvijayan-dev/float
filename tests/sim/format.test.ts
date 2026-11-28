import { describe, expect, it } from 'vitest';
import { formatClockTime, formatGameTime, formatMoney } from '../../src/ui/format.ts';

describe('UK English formats (R13)', () => {
  it('shows pounds sterling with pence and thousands commas', () => {
    expect(formatMoney(124_000)).toBe('£1,240.00');
    expect(formatMoney(0)).toBe('£0.00');
    expect(formatMoney(1)).toBe('£0.01');
    expect(formatMoney(10)).toBe('£0.10');
    expect(formatMoney(99)).toBe('£0.99');
    expect(formatMoney(100)).toBe('£1.00');
    expect(formatMoney(99_999)).toBe('£999.99');
    expect(formatMoney(100_000)).toBe('£1,000.00');
    expect(formatMoney(123_456_789)).toBe('£1,234,567.89');
    expect(formatMoney(100_000_000)).toBe('£1,000,000.00');
    expect(formatMoney(-1250)).toBe('−£12.50');
    expect(formatMoney(-1)).toBe('−£0.01');
    expect(() => formatMoney(0.5)).toThrow(RangeError);
  });

  it('shows game time as day and 24-hour clock', () => {
    expect(formatGameTime(6, 16 * 60 + 52)).toBe('Day 6 · 16:52');
    expect(formatGameTime(1, 540)).toBe('Day 1 · 09:00');
    expect(formatClockTime(0)).toBe('00:00');
    expect(formatClockTime(59)).toBe('00:59');
    expect(formatClockTime(60)).toBe('01:00');
    expect(formatClockTime(1019)).toBe('16:59');
    expect(formatClockTime(1020)).toBe('17:00');
  });
});
