import Link from 'next/link';
import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { Card, Empty, Tabs, Tag, Button, Input } from '@/components/ui';
import { fmtDay, fmtTime, gbp } from '@/lib/format';
import { cancelBooking } from '@/lib/actions/worker';

export const metadata = { title: 'Shifts' };
type Row = { id: string; title: string; start_at: string; end_at: string; pay_rate: number; slots: number; booking_mode: string; unpaid_break_minutes: number; clients: { name: string } | null };

export default async function ShiftsPage({ searchParams }: { searchParams: { tab?: string; date?: string } }) {
  const me = await requireRole('worker');
  const tab = searchParams.tab ?? 'available';
  const sb = supabaseServer();
  const nowIso = new Date().toISOString();
  const tabs = [{ href: '/shifts', label: 'Available' }, { href: '/shifts?tab=mine', label: 'My shifts' }, { href: '/shifts?tab=past', label: 'Past shifts' }];
  const current = tab === 'available' ? '/shifts' : `/shifts?tab=${tab}`;

  let openQ = sb.from('shifts').select('id, title, start_at, end_at, pay_rate, slots, booking_mode, unpaid_break_minutes, clients(name)')
    .eq('status', 'published').gt('start_at', nowIso).order('start_at').limit(100);
  if (searchParams.date) {
    const start = new Date(`${searchParams.date}T00:00:00Z`);
    openQ = openQ.gte('start_at', start.toISOString()).lt('start_at', new Date(start.getTime() + 86400000).toISOString());
  }
  // Load my bookings and (on the Available tab) open shifts at the same time.
  const [{ data: myBookings }, open] = await Promise.all([
    sb.from('shift_bookings').select('id, status, shift_id').eq('worker_id', me.id),
    tab === 'available' ? openQ : Promise.resolve({ data: null }),
  ]);
  const mine = new Map((myBookings ?? []).filter((b) => !['cancelled', 'declined'].includes(b.status)).map((b) => [b.shift_id, b]));

  let body: React.ReactNode;
  if (tab === 'available') {
    const { data } = open;
    const rows = ((data ?? []) as unknown as Row[]).filter((s) => !mine.has(s.id));
    const { data: counts } = rows.length ? await sb.rpc('shift_counts', { p_ids: rows.map((r) => r.id) }) : { data: [] };
    const filled = new Map(((counts ?? []) as { shift_id: string; confirmed: number }[]).map((c) => [c.shift_id, c.confirmed]));
    body = (
      <>
        <form className="mb-3 flex gap-2">
          <input type="hidden" name="tab" value="available" />
          <Input type="date" name="date" defaultValue={searchParams.date} aria-label="Filter by date" />
          <Button type="submit">Filter</Button>
          {searchParams.date && <Link href="/shifts" className="grid place-items-center px-2 text-sm underline">Clear</Link>}
        </form>
        {rows.length === 0 ? <Empty>No open shifts right now. We will notify you when new ones are posted.</Empty> : (
          <ul className="grid gap-2.5">
            {rows.map((s, i) => {
              const left = s.slots - (filled.get(s.id) ?? 0);
              return (
                <li key={s.id} className="item-in" style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}>
                  <Link href={`/shifts/${s.id}`} className="tap block rounded-2xl border border-stone-200 bg-white p-4 hover:border-stone-300 active:bg-stone-50">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold">{s.title}</p>
                        <p className="text-sm text-stone-500">{s.clients?.name}</p>
                      </div>
                      <p className="whitespace-nowrap font-semibold">{gbp(s.pay_rate)}/hr</p>
                    </div>
                    <div className="mt-3 flex items-center justify-between gap-2 text-sm">
                      <span className="text-stone-600">{fmtDay(s.start_at)} · {fmtTime(s.start_at)} to {fmtTime(s.end_at)}</span>
                      {left > 0 ? <Tag>{left} of {s.slots} left</Tag> : <Tag status="pending">Waitlist</Tag>}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </>
    );
  } else {
    const ids = [...mine.keys(), ...(myBookings ?? []).map((b) => b.shift_id)];
    const { data } = ids.length
      ? await sb.from('shifts').select('id, title, start_at, end_at, pay_rate, unpaid_break_minutes, clients(name)').in('id', ids)
          [tab === 'past' ? 'lt' : 'gte']('start_at', nowIso).order('start_at', { ascending: tab !== 'past' })
      : { data: [] };
    const shifts = (data ?? []) as unknown as Row[];
    const bookingIds = (myBookings ?? []).map((b) => b.id);
    const { data: ts } = tab === 'past' && bookingIds.length
      ? await sb.from('timesheets').select('booking_id, hours, status').in('booking_id', bookingIds) : { data: [] };
    const tsBy = new Map((ts ?? []).map((t) => [t.booking_id, t]));
    const byShift = new Map((myBookings ?? []).map((b) => [b.shift_id, b]));
    const list = shifts.filter((s) => tab === 'past' ? byShift.get(s.id)?.status === 'confirmed' : mine.has(s.id));
    body = list.length === 0 ? <Empty>{tab === 'past' ? 'No past shifts yet.' : 'Nothing booked yet. Find a shift in Available.'}</Empty> : (
      <ul className="grid gap-2.5">
        {list.map((s, i) => {
          const b = byShift.get(s.id)!;
          const t = tsBy.get(b.id);
          return (
            <li key={s.id} className="item-in" style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}>
              <Card>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{tab === 'past' ? s.clients?.name : s.title}</p>
                    <p className="text-sm text-stone-500">{fmtDay(s.start_at)} · {fmtTime(s.start_at)} to {fmtTime(s.end_at)}</p>
                  </div>
                  {tab === 'past' ? (
                    <div className="text-right"><p className="font-semibold">{t ? Number(t.hours).toFixed(2) : '0.00'} hrs</p><Tag status={t?.status ?? 'pending'}>{t ? undefined : 'No check-in'}</Tag></div>
                  ) : <Tag status={b.status} />}
                </div>
                {tab === 'mine' && (
                  <div className="mt-3 flex items-center justify-between">
                    <Link href={`/shifts/${s.id}`} className="text-sm font-medium underline underline-offset-4">Details</Link>
                    <form action={cancelBooking}><input type="hidden" name="booking_id" value={b.id} /><Button size="sm" variant="danger">Cancel</Button></form>
                  </div>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <>
      <h1 className="mb-3 text-2xl font-semibold tracking-tight">Shifts</h1>
      <div className="mb-4"><Tabs items={tabs} current={current} /></div>
      {body}
    </>
  );
}
