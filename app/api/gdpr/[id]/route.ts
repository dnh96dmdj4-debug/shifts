import { NextResponse } from 'next/server';
import { getProfile } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { UUID } from '@/lib/validation/schemas';

/** Subject access export for one worker, as JSON. Admin of the same agency only (enforced by RLS). */
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const me = await getProfile();
  if (!me || me.role !== 'admin' || !UUID.safeParse(params.id).success) return new NextResponse('Not found', { status: 404 });
  const sb = supabaseServer();
  const id = params.id;
  const [profile, details, bookings, availability, payslips] = await Promise.all([
    sb.from('profiles').select('id, full_name, email, phone, status, created_at').eq('id', id).maybeSingle(),
    sb.from('worker_details').select('*').eq('profile_id', id).maybeSingle(),
    sb.from('shift_bookings').select('status, booked_at, shifts(title, start_at, end_at, pay_rate), attendance(checked_in_at, checked_out_at), timesheets(hours, status)').eq('worker_id', id),
    sb.from('availability').select('weekday, period').eq('worker_id', id),
    sb.from('payslips').select('period_start, period_end, gross, net, created_at').eq('worker_id', id),
  ]);
  if (!profile.data) return new NextResponse('Not found', { status: 404 });
  const body = JSON.stringify({ exported_at: new Date().toISOString(), profile: profile.data, details: details.data, bookings: bookings.data, availability: availability.data, payslips: payslips.data }, null, 2);
  return new NextResponse(body, { headers: { 'Content-Type': 'application/json', 'Content-Disposition': `attachment; filename="worker-${id}.json"`, 'Cache-Control': 'no-store' } });
}
