'use server';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/server/auth';
import { verifyQr } from '@/lib/qr/token';
import { limited } from '@/lib/server/ratelimit';
import { calcHours } from '@/lib/hours';
import { WINDOW_AFTER_MS, WINDOW_BEFORE_MS } from '@/lib/server/checkin';

export type ScanCheck =
  | { ok: true; bookingId: string; type: 'in' | 'out'; worker: { name: string; photo: string | null }; shift: { title: string; start_at: string; end_at: string; client: string }; already: string | null }
  | { ok: false; error: string };

/** Validates a scanned token for this supervisor. Used by the page (preview) and the confirm action. */
export async function checkScan(token: string, supervisorClientId: string, agencyId: string, now = new Date()): Promise<ScanCheck> {
  const v = verifyQr(token, now.getTime());
  if (!v.ok) return { ok: false, error: v.reason === 'expired' ? 'This code has expired. Ask the worker to show a fresh code.' : 'This code is not valid.' };
  const db = supabaseAdmin();
  const { data: b } = await db.from('shift_bookings')
    .select('id, status, worker_id, agency_id, profiles!shift_bookings_worker_id_fkey(full_name, photo_path, status), shifts(title, start_at, end_at, client_id, status, clients(name)), attendance(checked_in_at, checked_out_at)')
    .eq('id', v.payload.b).maybeSingle();
  type B = { id: string; status: string; worker_id: string; agency_id: string;
    profiles: { full_name: string; photo_path: string | null; status: string };
    shifts: { title: string; start_at: string; end_at: string; client_id: string; status: string; clients: { name: string } | null };
    attendance: { checked_in_at: string | null; checked_out_at: string | null } | { checked_in_at: string | null; checked_out_at: string | null }[] | null };
  const r = b as unknown as B | null;
  if (!r || r.worker_id !== v.payload.w || r.agency_id !== agencyId) return { ok: false, error: 'This code is not valid.' };
  if (r.shifts.client_id !== supervisorClientId) return { ok: false, error: 'This worker is booked at a different site.' };
  if (r.status !== 'confirmed' || r.shifts.status === 'cancelled' || r.profiles.status === 'suspended') return { ok: false, error: 'This booking is not active.' };
  const t = now.getTime(), s = new Date(r.shifts.start_at).getTime(), e = new Date(r.shifts.end_at).getTime();
  if (t < s - WINDOW_BEFORE_MS || t > e + WINDOW_AFTER_MS) return { ok: false, error: 'This shift is outside the check-in window.' };
  const att = Array.isArray(r.attendance) ? r.attendance[0] ?? null : r.attendance;
  const type = v.payload.t;
  if (type === 'out' && !att?.checked_in_at) return { ok: false, error: 'The worker has not checked in yet.' };
  const already = type === 'in' ? att?.checked_in_at ?? null : att?.checked_out_at ?? null;
  let photo: string | null = null;
  if (r.profiles.photo_path) photo = (await db.storage.from('photos').createSignedUrl(r.profiles.photo_path, 120)).data?.signedUrl ?? null;
  return { ok: true, bookingId: r.id, type, already, worker: { name: r.profiles.full_name, photo },
    shift: { title: r.shifts.title, start_at: r.shifts.start_at, end_at: r.shifts.end_at, client: r.shifts.clients?.name ?? '' } };
}

export async function confirmScan(fd: FormData) {
  const me = await requireRole('supervisor');
  const token = String(fd.get('t') ?? '').slice(0, 1000);
  const gps = Number(fd.get('gps')) || null;
  const back = (m: string) => redirect(`/scan?msg=${encodeURIComponent(m)}`);
  if (await limited('scan', 60, 60, me.id)) back('Too many scans. Wait a minute.');
  const c = await checkScan(token, me.client_id!, me.agency_id!);
  if (!c.ok) back(c.error);
  if (!c.ok) return;
  if (c.already) redirect(`/scan?done=${c.type}&at=${encodeURIComponent(c.already)}&name=${encodeURIComponent(c.worker.name)}`); // idempotent repeat

  const db = supabaseAdmin();
  const now = new Date().toISOString();
  if (c.type === 'in') {
    await db.from('attendance').upsert({ booking_id: c.bookingId, agency_id: me.agency_id, checked_in_at: now, checked_in_by: me.id, gps_accuracy_m: gps }, { onConflict: 'booking_id', ignoreDuplicates: false });
  } else {
    const { data: att } = await db.from('attendance').update({ checked_out_at: now, checked_out_by: me.id }).eq('booking_id', c.bookingId).is('checked_out_at', null).select('checked_in_at').maybeSingle();
    if (att) {
      const [{ data: sh }, { data: ag }] = await Promise.all([
        db.from('shift_bookings').select('shifts(unpaid_break_minutes)').eq('id', c.bookingId).single(),
        db.from('agencies').select('rounding_minutes').eq('id', me.agency_id!).single(),
      ]);
      const brk = (sh?.shifts as unknown as { unpaid_break_minutes: number }).unpaid_break_minutes;
      const hours = calcHours(att.checked_in_at!, now, brk, ag?.rounding_minutes ?? 0);
      await db.from('timesheets').upsert({ booking_id: c.bookingId, agency_id: me.agency_id, hours, status: 'pending' }, { onConflict: 'booking_id' });
    }
  }
  redirect(`/scan?done=${c.type}&at=${encodeURIComponent(now)}&name=${encodeURIComponent(c.worker.name)}`);
}
