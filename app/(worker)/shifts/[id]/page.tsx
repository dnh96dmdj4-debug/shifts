import { notFound } from 'next/navigation';
import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { ButtonLink, Card, Tag } from '@/components/ui';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { fmtDay, fmtTime, gbp } from '@/lib/format';
import { calcHours } from '@/lib/hours';
import { bookShift } from '@/lib/actions/worker';
import { UUID } from '@/lib/validation/schemas';

export default async function ShiftDetail({ params }: { params: { id: string } }) {
  const me = await requireRole('worker');
  if (!UUID.safeParse(params.id).success) notFound();
  const sb = supabaseServer();
  const { data: s } = await sb.from('shifts').select('*, clients(name, address)').eq('id', params.id).maybeSingle();
  if (!s) notFound();
  const [{ data: counts }, { data: booking }] = await Promise.all([
    sb.rpc('shift_counts', { p_ids: [s.id] }),
    sb.from('shift_bookings').select('status').eq('shift_id', s.id).eq('worker_id', me.id).maybeSingle(),
  ]);
  const left = s.slots - ((counts as { confirmed: number }[] | null)?.[0]?.confirmed ?? 0);
  const active = booking && !['cancelled', 'declined'].includes(booking.status);
  const rows: [string, string][] = [
    ['Date', fmtDay(s.start_at)], ['Time', `${fmtTime(s.start_at)} to ${fmtTime(s.end_at)}`],
    ['Unpaid break', `${s.unpaid_break_minutes} min`], ['Pay', `${gbp(s.pay_rate)} per hour`],
    ['Paid hours', calcHours(s.start_at, s.end_at, s.unpaid_break_minutes).toFixed(2)],
    ['Location', [s.location, s.clients?.address].filter(Boolean).join(', ') || '-'], ['Places left', `${Math.max(0, left)} of ${s.slots}`],
  ];
  return (
    <>
      <ButtonLink href="/shifts" variant="ghost" size="sm" className="-ml-2 mb-2">Back to shifts</ButtonLink>
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div><h1 className="text-xl font-semibold">{s.title}</h1><p className="text-stone-500">{s.clients?.name}</p></div>
          <Tag>{s.booking_mode === 'instant' ? 'Instant booking' : 'Needs approval'}</Tag>
        </div>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[15px]">
          {rows.map(([k, v]) => (<div key={k} className="contents"><dt className="text-stone-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div>))}
        </dl>
        {s.notes && <p className="mt-4 rounded-xl bg-stone-100 p-3 text-sm text-stone-700">{s.notes}</p>}
      </Card>
      <div className="mt-4">
        {active ? (
          <div className="flex items-center justify-between rounded-2xl bg-white p-4"><span className="font-medium">Your booking</span><Tag status={booking!.status} /></div>
        ) : s.status !== 'published' ? (
          <p className="text-center text-stone-500">This shift is no longer open.</p>
        ) : (
          <form action={bookShift}>
            <input type="hidden" name="shift_id" value={s.id} />
            <SubmitButton variant="primary" full pendingText="Booking">
              {s.booking_mode === 'approval' ? 'Request shift' : left > 0 ? 'Book shift' : 'Join waitlist'}
            </SubmitButton>
          </form>
        )}
      </div>
    </>
  );
}
