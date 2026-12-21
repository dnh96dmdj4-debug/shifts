import { describe, expect, it } from 'vitest';
import { calcHours } from '@/lib/hours';

describe('calcHours', () => {
  it('subtracts the unpaid break', () => expect(calcHours('2026-01-01T08:00:00Z', '2026-01-01T16:00:00Z', 30)).toBe(7.5));
  it('rounds to the agency setting', () => expect(calcHours('2026-01-01T08:00:00Z', '2026-01-01T16:07:00Z', 30, 15)).toBe(7.5));
  it('handles overnight shifts', () => expect(calcHours('2026-01-01T21:00:00Z', '2026-01-02T07:00:00Z', 30)).toBe(9.5));
  it('never goes negative', () => expect(calcHours('2026-01-01T08:00:00Z', '2026-01-01T08:10:00Z', 30)).toBe(0));
  it('returns 0 when check-out is before check-in', () => expect(calcHours('2026-01-01T10:00:00Z', '2026-01-01T09:00:00Z', 0)).toBe(0));
});
