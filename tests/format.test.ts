import { describe, expect, it } from 'vitest';
import { londonToIso, weekStart } from '@/lib/format';

describe('London time', () => {
  it('converts winter time (GMT)', () => expect(londonToIso('2026-12-21', '14:00')).toBe('2026-12-21T14:00:00.000Z'));
  it('converts summer time (BST)', () => expect(londonToIso('2026-07-01', '14:00')).toBe('2026-07-01T13:00:00.000Z'));
  it('finds Monday of the week', () => expect(weekStart(new Date('2026-12-20T12:00:00Z'))).toBe('2026-12-14'));
});
