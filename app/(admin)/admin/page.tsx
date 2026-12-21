import Link from 'next/link';
import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { Avatar, ButtonLink, Card, Empty, PageHead, Tag, Button } from '@/components/ui';
import { decideBooking } from '@/lib/actions/admin';
import { fmtDay, fmtTime } from '@/lib/format';
import { AutoRefresh } from '@/components/admin/AutoRefresh';

export const metadata = { title: 'Overview' };
export const dynamic = 'force-dynamic';

export default async function Overview() {
  const me = await requireRole('admin');
  const sb = supabaseServer();
  const now = new Date();
  const weekOut = new Date(now.getTime() + 7 * 86400000).toISOString();
  const dayStart = new Date(now.getTime() - 14 * 3600000).toISOString();
  const dayEnd = new Date(now.getTime() + 14 * 3600000).toISOString();
  const [{ data: up }, { data: pend }, { count: tsPending }, { data: today }] = await Promise.all([
    sb.from('shifts').select('id, slots, shift_bookings(status)').eq('status', 'published').gte('start_at', now.toISOString()).lt('start_at', weekOut),
    sb.from('shift_bookings').select('id, profiles!shift_bookings_worker_id_fkey(full_name), shifts(id, title, start_at)').eq('status', 'pending').order('booked_at').limit(20),
    sb.from('timesheets').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    sb.from('shift_bookings').select('id, profiles!shift_bookings_worker_id_fkey(full_name), shifts!inner(title, start_at, end_at, clients(name)), attendance(checked_in_at, checked_out_at)')
      .eq('status', 'confirmed').gte('shifts.start_at', dayStart).lte('shifts.start_at', dayEnd).limit(50),
  ]);
  const cap = (up ?? []).reduce((a, s) => a + s.slots, 0);
  const filled = (up ?? []).reduce((a, s) => a + Math.min(s.slots, (s.shift_bookings as { status: string }[]).filter((b) => b.status === 'confirmed').length), 0);
  type P = { id: string; profiles: { full_name: string }; shifts: { id: string; title: string; start_at: string } };
  type T = { id: string; profiles: { full_name: string }; shifts: { title: string; start_at: string; end_at: string; clients: { name: string } | null }; attendance: { checked_in_at: string | null; checked_out_at: string | null } | { checked_in_at: string | null; checked_out_at: string | null }[] | null };
  const kpis = [
    ['Shifts next 7 days', String(up?.length ?? 0), `${cap} places`],
    ['Places filled', cap ? `${Math.round((filled / cap) * 100)}%` : '-', `${filled} of ${cap}`],
    ['Booking requests', String(pend?.length ?? 0), 'Waiting for you'],
    ['Timesheets to approve', String(tsPending ?? 0), 'From check-ins'],
  ];
  return (
    <>
      <AutoRefresh />
      <PageHead title={`Hello, ${me.full_name.split(' ')[0]}`} sub={fmtDay(now.toISOString())} actions={<ButtonLink href="/admin/shifts/new" variant="primary">New shift</ButtonLink>} />
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(([l, v, s]) => <Card key={l}><p className="text-sm text-stone-500">{l}</p><p className="mt-1 text-3xl font-semibold tracking-tight">{v}</p><p className="text-xs text-stone-500">{s}</p></Card>)}
      </div>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Card>
          <h2 className="mb-2 font-semibold">Booking requests</h2>
          {!pend?.length ? <p className="py-4 text-sm text-stone-500">All caught up.</p> : (pend as unknown as P[]).map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 py-3 last:border-0">
              <div className="flex items-center gap-3"><Avatar name={b.profiles.full_name} /><div><p className="font-medium">{b.profiles.full_name}</p>
                <Link href={`/admin/shifts/${b.shifts.id}`} className="text-sm text-stone-500 hover:underline">{b.shifts.title} · {fmtDay(b.shifts.start_at)} {fmtTime(b.shifts.start_at)}</Link></div></div>
              <div className="flex gap-2">
                <form action={decideBooking}><input type="hidden" name="booking_id" value={b.id} /><input type="hidden" name="approve" value="0" /><Button size="sm">Decline</Button></form>
                <form action={decideBooking}><input type="hidden" name="booking_id" value={b.id} /><input type="hidden" name="approve" value="1" /><Button size="sm" variant="primary">Approve</Button></form>
              </div>
            </div>
          ))}
        </Card>
        <Card>
          <h2 className="mb-2 font-semibold">Live attendance</h2>
          {!today?.length ? <Empty>No shifts running around now.</Empty> : (today as unknown as T[]).map((b) => {
            const a = Array.isArray(b.attendance) ? b.attendance[0] : b.attendance;
            return (
              <div key={b.id} className="flex items-center justify-between gap-3 border-b border-stone-100 py-3 last:border-0">
                <div className="flex items-center gap-3"><Avatar name={b.profiles.full_name} /><div><p className="font-medium">{b.profiles.full_name}</p><p className="text-sm text-stone-500">{b.shifts.clients?.name} · {fmtTime(b.shifts.start_at)}</p></div></div>
                {a?.checked_out_at ? <Tag status="exported">Out {fmtTime(a.checked_out_at)}</Tag> : a?.checked_in_at ? <Tag status="confirmed">In {fmtTime(a.checked_in_at)}</Tag> : <Tag>Not arrived</Tag>}
              </div>
            );
          })}
        </Card>
      </div>
    </>
  );
}
