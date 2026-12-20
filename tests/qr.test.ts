import { describe, expect, it } from 'vitest';
import { signQr, verifyQr } from '@/lib/qr/token';

const KEY = 'k'.repeat(40);
const p = { b: '11111111-1111-1111-1111-111111111111', w: '22222222-2222-2222-2222-222222222222', t: 'in' as const };

describe('QR tokens', () => {
  it('accepts a fresh token', () => {
    const t = signQr(p, 1_000_000, KEY);
    const r = verifyQr(t, 1_000_000 + 10_000, KEY);
    expect(r.ok && r.payload.b).toBe(p.b);
  });
  it('rejects an expired token', () => {
    const t = signQr(p, 1_000_000, KEY);
    expect(verifyQr(t, 1_000_000 + 31_000, KEY)).toEqual({ ok: false, reason: 'expired' });
  });
  it('rejects a tampered payload', () => {
    const [body, sig] = signQr(p, Date.now(), KEY).split('.');
    const forged = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, 'base64url').toString()), t: 'out' })).toString('base64url');
    expect(verifyQr(`${forged}.${sig}`, Date.now(), KEY)).toEqual({ ok: false, reason: 'signature' });
  });
  it('rejects a token signed with another key', () => {
    expect(verifyQr(signQr(p, Date.now(), 'x'.repeat(40)), Date.now(), KEY).ok).toBe(false);
  });
  it('rejects junk', () => {
    expect(verifyQr('abc', Date.now(), KEY).ok).toBe(false);
    expect(verifyQr('a.b.c', Date.now(), KEY).ok).toBe(false);
  });
});
