import 'server-only';
import { supabaseAdmin } from '@/lib/supabase/admin';

export const WINDOW_BEFORE_MS = 2 * 3600_000;
export const WINDOW_AFTER_MS = 2 * 3600_000;

/** The worker's next confirmed booking whose shift is within the check-in window (2h before start to 2h after end). */
export async function nextCheckin(workerId: string, now = new Date()) {
  const db = supabaseAdmin();
  const from = new Date(now.getTime() - WINDOW_AFTER_MS - 24 * 3600_000).toISOString();
  const to = new Date(now.getTime() + WINDOW_BEFORE_MS).toISOString();
  const { data } = await db
    .from('shift_bookings')
    .select('id, worker_id, shifts!inner(id, title, start_at, end_at, client_id, unpaid_break_minutes, status, clients(name)), attendance(checked_in_at, checked_out_at)')
    .eq('worker_id', workerId).eq('status', 'confirmed')
    .gte('shifts.start_at', from).lte('shifts.start_at', to).neq('shifts.status', 'cancelled');
  type R = { id: string; shifts: { id: string; title: string; start_at: string; end_at: string; client_id: string; unpaid_break_minutes: number; clients: { name: string } | null };
    attendance: { checked_in_at: string | null; checked_out_at: string | null } | { checked_in_at: string | null; checked_out_at: string | null }[] | null };
  const rows = ((data ?? []) as unknown as R[])
    .map((r) => ({ ...r, att: Array.isArray(r.attendance) ? r.attendance[0] ?? null : r.attendance }))
    .filter((r) => {
      const s = new Date(r.shifts.start_at).getTime(), e = new Date(r.shifts.end_at).getTime();
      return now.getTime() >= s - WINDOW_BEFORE_MS && now.getTime() <= e + WINDOW_AFTER_MS && !r.att?.checked_out_at;
    })
    .sort((a, b) => a.shifts.start_at.localeCompare(b.shifts.start_at));
  const r = rows[0];
  if (!r) return null;
  return { bookingId: r.id, shift: r.shifts, type: (r.att?.checked_in_at ? 'out' : 'in') as 'in' | 'out', checkedInAt: r.att?.checked_in_at ?? null };
}
