import { describe, expect, it } from 'vitest';
import { shiftSchema, supervisorSchema, passwordSchema } from '@/lib/validation/schemas';

describe('validation', () => {
  it('rejects a shift with no client', () => {
    expect(shiftSchema.safeParse({ title: 'x', date: '2026-01-01', start: '09:00', end: '17:00', unpaid_break_minutes: 0, pay_rate: 12, slots: 1, booking_mode: 'instant' }).success).toBe(false);
  });
  it('requires a supervisor PIN of 8 or more', () => {
    expect(supervisorSchema.safeParse({ full_name: 'Sam', email: 's@x.co', client_id: '11111111-1111-1111-1111-111111111111', password: '1234567' }).success).toBe(false);
  });
  it('requires matching passwords', () => {
    expect(passwordSchema.safeParse({ password: 'abcdefghij', confirm: 'abcdefghik' }).success).toBe(false);
  });
});
