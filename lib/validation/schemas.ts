import { z } from 'zod';

const uuid = z.string().uuid();
const time = z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM');
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date');
const phone = z.string().trim().max(30).regex(/^[0-9+()\s-]*$/, 'Enter a valid phone number');

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(1).max(200),
  agency: z.string().trim().max(60).optional().default(''),
  area: z.enum(['worker', 'admin', 'supervisor']),
  next: z.string().max(500).optional().default(''),
});

export const passwordSchema = z
  .object({ password: z.string().min(10, 'Use at least 10 characters').max(200), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] });

export const emailSchema = z.object({ email: z.string().trim().toLowerCase().email().max(254) });

export const workerSchema = z.object({
  full_name: z.string().trim().min(2, 'Enter a name').max(120),
  email: z.string().trim().toLowerCase().email('Enter a valid email').max(254),
  phone: phone.optional().default(''),
});

const loginPassword = z.string().min(8, 'Password must be at least 8 characters').max(200);
export const newWorkerSchema = workerSchema.extend({ password: loginPassword });
export const workerCsvRow = newWorkerSchema;
export const setPasswordSchema = z.object({ id: z.string().uuid(), password: loginPassword });

export const clientSchema = z.object({
  name: z.string().trim().min(2).max(120),
  address: z.string().trim().max(300).optional().default(''),
});

export const supervisorSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  email: z.string().trim().toLowerCase().email().max(254),
  client_id: uuid,
  password: z.string().min(8, 'Use at least 8 characters').max(200),
});

export const shiftSchema = z
  .object({
    client_id: uuid,
    title: z.string().trim().min(2).max(120),
    location: z.string().trim().max(200).optional().default(''),
    date: date,
    start: time,
    end: time,
    unpaid_break_minutes: z.coerce.number().int().min(0).max(240),
    pay_rate: z.coerce.number().min(0).max(1000),
    slots: z.coerce.number().int().min(1).max(500),
    booking_mode: z.enum(['instant', 'approval']),
    notes: z.string().trim().max(2000).optional().default(''),
    publish: z.enum(['0', '1']).optional().default('0'),
  });

export const timeEditSchema = z.object({
  booking_id: uuid,
  date: date,
  check_in: time,
  check_out: time,
  reason: z.string().trim().min(5, 'Give a reason of at least 5 characters').max(500),
});

export const payslipSchema = z.object({
  worker_id: uuid,
  period_start: date,
  period_end: date,
  gross: z.coerce.number().min(0).max(1_000_000),
  net: z.coerce.number().min(0).max(1_000_000),
});

export const agencySchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9-]{2,60}$/, 'Lowercase letters, numbers and dashes only'),
  timezone: z.string().default('Europe/London'),
  admin_name: z.string().trim().min(2).max(120),
  admin_email: z.string().trim().toLowerCase().email(),
});

export const availabilitySchema = z.array(
  z.object({ weekday: z.number().int().min(1).max(7), period: z.enum(['morning', 'afternoon', 'night']) }),
).max(21);

export const pushSubSchema = z.object({
  endpoint: z.string().url().max(1000),
  keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }),
});

export const UUID = uuid;
