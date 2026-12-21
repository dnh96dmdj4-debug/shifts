import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';

export type QrPayload = { b: string; w: string; t: 'in' | 'out'; e: number };
export const QR_TTL_SECONDS = 30;

const b64 = (s: string | Buffer) => Buffer.from(s).toString('base64url');

function secret(): string {
  const s = process.env.QR_SIGNING_SECRET;
  if (!s || s.length < 32) throw new Error('QR_SIGNING_SECRET must be at least 32 characters');
  return s;
}

export function signQr(p: Omit<QrPayload, 'e'>, now = Date.now(), key = secret()): string {
  const body = b64(JSON.stringify({ ...p, e: Math.floor(now / 1000) + QR_TTL_SECONDS }));
  const sig = createHmac('sha256', key).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export type VerifyResult = { ok: true; payload: QrPayload } | { ok: false; reason: 'malformed' | 'signature' | 'expired' };

export function verifyQr(token: string, now = Date.now(), key = secret()): VerifyResult {
  const [body, sig] = token.split('.');
  if (!body || !sig || token.split('.').length !== 2) return { ok: false, reason: 'malformed' };
  const expected = createHmac('sha256', key).update(body).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return { ok: false, reason: 'signature' };
  let p: QrPayload;
  try {
    p = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, reason: 'malformed' };
  }
  if (typeof p.e !== 'number' || p.e * 1000 < now) return { ok: false, reason: 'expired' };
  if (!['in', 'out'].includes(p.t) || typeof p.b !== 'string' || typeof p.w !== 'string') return { ok: false, reason: 'malformed' };
  return { ok: true, payload: p };
}
