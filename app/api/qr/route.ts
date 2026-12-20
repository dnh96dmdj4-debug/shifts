import { NextResponse } from 'next/server';
import QRCode from 'qrcode';
import { getProfile } from '@/lib/server/auth';
import { nextCheckin } from '@/lib/server/checkin';
import { signQr, QR_TTL_SECONDS } from '@/lib/qr/token';
import { APP_URL } from '@/lib/env';

export const dynamic = 'force-dynamic';

export async function GET() {
  const me = await getProfile();
  if (!me || me.role !== 'worker' || me.status === 'suspended') return NextResponse.json({ error: 'unauthorised' }, { status: 401 });
  const next = await nextCheckin(me.id);
  if (!next) return NextResponse.json({ none: true }, { headers: { 'Cache-Control': 'no-store' } });
  const token = signQr({ b: next.bookingId, w: me.id, t: next.type });
  const url = `${APP_URL}/scan?t=${token}`;
  const svg = await QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#1c1917', light: '#ffffff' } });
  return NextResponse.json(
    { svg, type: next.type, ttl: QR_TTL_SECONDS, checkedInAt: next.checkedInAt },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}
