import { describe, expect, test } from 'vitest';
import { addDays, buildDays, weekdayOf } from './lib.js';
import { formatDate, formatTime } from './format.js';

describe('date helpers', () => {
  test('addDays crosses month and year boundaries', () => {
    expect(addDays('2026-11-29', 1)).toBe('2026-11-30');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  test('weekdayOf uses Sunday = 0', () => {
    expect(weekdayOf('2026-11-29')).toBe(0);
    expect(weekdayOf('2026-11-30')).toBe(1);
  });
  test('buildDays marks closed weekdays', () => {
    const days = buildDays('2026-11-29', 3, [1, 2]);
    expect(days.map((d) => d.open)).toEqual([false, true, true]);
  });
});

describe('formatting', () => {
  test('formats times in 12-hour clock', () => {
    expect(formatTime('00:00')).toBe('12:00 AM');
    expect(formatTime('09:30')).toBe('9:30 AM');
    expect(formatTime('12:15')).toBe('12:15 PM');
    expect(formatTime('16:45')).toBe('4:45 PM');
  });
  test('formats dates without timezone drift', () => {
    expect(formatDate('2026-11-30')).toMatch(/Mon.*30 Nov 2026/);
  });
});
