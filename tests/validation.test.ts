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

import { newWorkerSchema, setPasswordSchema } from '@/lib/validation/schemas';
describe('agency-set worker passwords', () => {
  it('requires a password of 8 or more when adding a worker', () => {
    expect(newWorkerSchema.safeParse({ full_name: 'Amara Okafor', email: 'a@x.co', password: 'short' }).success).toBe(false);
    expect(newWorkerSchema.safeParse({ full_name: 'Amara Okafor', email: 'a@x.co', password: 'longenough' }).success).toBe(true);
  });
  it('requires a worker id and password to reset', () => {
    expect(setPasswordSchema.safeParse({ id: 'nope', password: 'longenough' }).success).toBe(false);
  });
});
