import { notFound } from 'next/navigation';
import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { Avatar, Button, ButtonLink, Card, Empty, PageHead, Select, Tag } from '@/components/ui';
import { ShiftForm } from '@/components/admin/ShiftForm';
import { assignWorker, cancelShift, decideBooking, duplicateShift, publishShift } from '@/lib/actions/admin';
import { fmtDay, fmtTime, gbp } from '@/lib/format';
import { UUID } from '@/lib/validation/schemas';

const londonParts = (iso: string) => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
    .formatToParts(new Date(iso)).reduce<Record<string, string>>((a, x) => ((a[x.type] = x.value), a), {});
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour === '24' ? '00' : p.hour}:${p.minute}` };
};

export default async function ShiftAdminDetail({ params, searchParams }: { params: { id: string }; searchParams: { edit?: string } }) {
  await requireRole('admin');
  if (!UUID.safeParse(params.id).success) notFound();
  const sb = supabaseServer();
  const { data: s } = await sb.from('shifts').select('*, clients(name)').eq('id', params.id).maybeSingle();
  if (!s) notFound();
  const [{ data: bookings }, { data: clients }, { data: workers }] = await Promise.all([
    sb.from('shift_bookings').select('id, status, booked_at, profiles!shift_bookings_worker_id_fkey(id, full_name, photo_path)').eq('shift_id', s.id).order('booked_at'),
    sb.from('clients').select('id, name').order('name'),
    sb.from('profiles').select('id, full_name').eq('role', 'worker').eq('status', 'active').order('full_name'),
  ]);
  type B = { id: string; status: string; booked_at: string; profiles: { id: string; full_name: string; photo_path: string | null } };
  const list = (bookings ?? []) as unknown as B[];
  const paths = list.map((b) => b.profiles.photo_path).filter((p): p is string => !!p);
  const signed = paths.length ? (await supabaseAdmin().storage.from('photos').createSignedUrls(paths, 300)).data ?? [] : [];
  const photo = new Map(signed.map((x) => [x.path, x.signedUrl]));
  const booked = new Set(list.filter((b) => !['cancelled', 'declined'].includes(b.status)).map((b) => b.profiles.id));
  const conf = list.filter((b) => b.status === 'confirmed').length;
  const a = londonParts(s.start_at), e = londonParts(s.end_at);
  const hidden = <input type="hidden" name="id" value={s.id} />;

  return (
    <>
      <ButtonLink href="/admin/shifts" variant="ghost" size="sm" className="-ml-2 mb-2">All shifts</ButtonLink>
      <PageHead title={s.title} sub={`${s.clients?.name} · ${fmtDay(s.start_at)} ${fmtTime(s.start_at)} to ${fmtTime(s.end_at)} · ${gbp(s.pay_rate)}/hr`}
        actions={<>
          <Tag status={s.status} />
          {s.status === 'draft' && <form action={publishShift}>{hidden}<Button variant="primary" size="sm">Publish</Button></form>}
          <form action={duplicateShift}>{hidden}<Button size="sm">Duplicate to next week</Button></form>
          {s.status !== 'cancelled' && <ButtonLink href={searchParams.edit ? `/admin/shifts/${s.id}` : `/admin/shifts/${s.id}?edit=1`} size="sm">{searchParams.edit ? 'Close edit' : 'Edit'}</ButtonLink>}
          {s.status !== 'cancelled' && <form action={cancelShift}>{hidden}<Button variant="danger" size="sm">Cancel shift</Button></form>}
        </>} />
      {searchParams.edit && (
        <Card className="mb-5 max-w-3xl p-5">
          <ShiftForm clients={clients ?? []} d={{ id: s.id, client_id: s.client_id, title: s.title, location: s.location ?? '', date: a.date, start: a.time, end: e.time,
            unpaid_break_minutes: s.unpaid_break_minutes, pay_rate: Number(s.pay_rate), slots: s.slots, booking_mode: s.booking_mode, notes: s.notes ?? '' }} />
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card>
          <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">Bookings</h2><span className="text-sm text-stone-500">{conf} of {s.slots} filled · {s.booking_mode === 'instant' ? 'Instant' : 'Approval'}</span></div>
          {!list.length ? <Empty>No bookings yet.</Empty> : list.map((b) => (
            <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 py-3 last:border-0">
              <div className="flex items-center gap-3"><Avatar name={b.profiles.full_name} src={b.profiles.photo_path ? photo.get(b.profiles.photo_path) : null} /><div><p className="font-medium">{b.profiles.full_name}</p><p className="text-xs text-stone-500">Booked {fmtDay(b.booked_at)} {fmtTime(b.booked_at)}</p></div></div>
              <div className="flex items-center gap-2">
                <Tag status={b.status} />
                {['pending', 'waitlist'].includes(b.status) && <>
                  <form action={decideBooking}><input type="hidden" name="booking_id" value={b.id} /><input type="hidden" name="approve" value="0" /><Button size="sm">Decline</Button></form>
                  <form action={decideBooking}><input type="hidden" name="booking_id" value={b.id} /><input type="hidden" name="approve" value="1" /><Button size="sm" variant="primary">Approve</Button></form>
                </>}
                {b.status === 'confirmed' && <form action={decideBooking}><input type="hidden" name="booking_id" value={b.id} /><input type="hidden" name="approve" value="0" /><Button size="sm" variant="ghost">Remove</Button></form>}
              </div>
            </div>
          ))}
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold">Assign a worker</h2>
          <form action={assignWorker} className="grid gap-3">
            <input type="hidden" name="shift_id" value={s.id} />
            <Select name="worker_id" aria-label="Worker" required defaultValue="">
              <option value="" disabled>Choose a worker</option>
              {(workers ?? []).filter((w) => !booked.has(w.id)).map((w) => <option key={w.id} value={w.id}>{w.full_name}</option>)}
            </Select>
            <Button variant="primary" disabled={s.status === 'cancelled'}>Assign</Button>
          </form>
          <p className="mt-3 text-xs text-stone-500">Overlapping shifts are blocked automatically.</p>
        </Card>
      </div>
    </>
  );
}
