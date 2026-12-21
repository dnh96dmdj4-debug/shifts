'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { requireRole } from '@/lib/server/auth';
import { UUID, availabilitySchema, pushSubSchema } from '@/lib/validation/schemas';
import { z } from 'zod';

const msg = (path: string, m: string) => redirect(`${path}?msg=${encodeURIComponent(m)}`);
const friendly = (e: string) =>
  e.includes('Overlaps') ? 'You already have a shift at that time.'
  : e.includes('Too late') ? 'It is too late to cancel online. Contact your agency.'
  : e.includes('started') ? 'This shift has already started.'
  : 'Something went wrong. Try again.';

export async function bookShift(fd: FormData) {
  await requireRole('worker');
  const id = UUID.parse(fd.get('shift_id'));
  const { data, error } = await supabaseServer().rpc('book_shift', { p_shift_id: id });
  if (error) msg(`/shifts/${id}`, friendly(error.message));
  revalidatePath('/shifts');
  msg('/shifts?tab=mine', data === 'confirmed' ? 'Booked. See you there.' : data === 'pending' ? 'Request sent. We will let you know.' : 'The shift is full. You are on the waitlist.');
}

export async function cancelBooking(fd: FormData) {
  await requireRole('worker');
  const id = UUID.parse(fd.get('booking_id'));
  const { error } = await supabaseServer().rpc('cancel_my_booking', { p_booking_id: id });
  if (error) msg('/shifts?tab=mine', friendly(error.message));
  revalidatePath('/shifts');
  msg('/shifts?tab=mine', 'Booking cancelled');
}

export async function saveAvailability(slots: { weekday: number; period: string }[]) {
  const me = await requireRole('worker');
  const parsed = availabilitySchema.parse(slots);
  const sb = supabaseServer();
  await sb.from('availability').delete().eq('worker_id', me.id);
  if (parsed.length)
    await sb.from('availability').insert(parsed.map((s) => ({ ...s, worker_id: me.id, agency_id: me.agency_id })));
  revalidatePath('/availability');
  return { ok: true };
}

export async function savePushSubscription(sub: unknown) {
  const me = await requireRole('worker');
  const s = pushSubSchema.parse(sub);
  await supabaseServer().from('push_subscriptions').upsert({ profile_id: me.id, endpoint: s.endpoint, keys: s.keys }, { onConflict: 'endpoint' });
  return { ok: true };
}

const prefsSchema = z.object({
  push_enabled: z.enum(['on']).optional(),
  email_enabled: z.enum(['on']).optional(),
  quiet_start: z.string().regex(/^(\d{2}:\d{2})?$/).optional().default(''),
  quiet_end: z.string().regex(/^(\d{2}:\d{2})?$/).optional().default(''),
});
export async function savePrefs(fd: FormData) {
  const me = await requireRole('worker');
  const p = prefsSchema.parse(Object.fromEntries(fd));
  await supabaseServer().from('notification_preferences').upsert({
    profile_id: me.id, push_enabled: !!p.push_enabled, email_enabled: !!p.email_enabled,
    quiet_start: p.quiet_start || null, quiet_end: p.quiet_end || null,
  });
  msg('/profile', 'Notification settings saved');
}

export async function markAllRead() {
  const me = await requireRole('worker');
  await supabaseServer().from('notifications').update({ read_at: new Date().toISOString() }).eq('profile_id', me.id).is('read_at', null);
  revalidatePath('/notifications');
}
