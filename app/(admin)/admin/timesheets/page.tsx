import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { Button, Card, Empty, Input, PageHead, Select, Table, Tag } from '@/components/ui';
import { EditTimesForm } from '@/components/admin/forms';
import { approveTimesheets, exportWeek } from '@/lib/actions/admin';
import { fmtDay, fmtTime, weekStart } from '@/lib/format';
import { calcHours } from '@/lib/hours';

export const metadata = { title: 'Timesheets' };
export const dynamic = 'force-dynamic';

const lp = (iso: string) => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
    .formatToParts(new Date(iso)).reduce<Record<string, string>>((a, x) => ((a[x.type] = x.value), a), {});
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour === '24' ? '00' : p.hour}:${p.minute}` };
};

export default async function Timesheets({ searchParams }: { searchParams: { week?: string; client?: string; worker?: string; status?: string; edit?: string; download?: string } }) {
  await requireRole('admin');
  const week = /^\d{4}-\d{2}-\d{2}$/.test(searchParams.week ?? '') ? searchParams.week! : weekStart();
  const from = new Date(`${week}T00:00:00Z`), to = new Date(from.getTime() + 7 * 86400000);
  const sb = supabaseServer();
  let q = sb.from('shift_bookings')
    .select('id, worker_id, profiles!shift_bookings_worker_id_fkey(full_name), shifts!inner(title, start_at, end_at, unpaid_break_minutes, client_id, clients(name)), attendance(checked_in_at, checked_out_at, adjusted), timesheets(id, hours, status)')
    .eq('status', 'confirmed').gte('shifts.start_at', from.toISOString()).lt('shifts.start_at', to.toISOString()).lt('shifts.start_at', new Date().toISOString());
  if (searchParams.client) q = q.eq('shifts.client_id', searchParams.client);
  if (searchParams.worker) q = q.eq('worker_id', searchParams.worker);
  const [{ data }, { data: clients }, { data: workers }, { data: batches }] = await Promise.all([
    q, sb.from('clients').select('id, name').order('name'), sb.from('profiles').select('id, full_name').eq('role', 'worker').order('full_name'),
    sb.from('export_batches').select('id, label, week_start, row_count, created_at').order('created_at', { ascending: false }).limit(10),
  ]);
  type One<T> = T | T[] | null;
  const one = <T,>(x: One<T>) => (Array.isArray(x) ? x[0] ?? null : x);
  type R = { id: string; profiles: { full_name: string }; shifts: { title: string; start_at: string; end_at: string; unpaid_break_minutes: number; clients: { name: string } | null };
    attendance: One<{ checked_in_at: string | null; checked_out_at: string | null; adjusted: boolean }>; timesheets: One<{ id: string; hours: number; status: string }> };
  let rows = ((data ?? []) as unknown as R[]).map((r) => ({ ...r, a: one(r.attendance), t: one(r.timesheets) }));
  if (searchParams.status) rows = rows.filter((r) => (r.t?.status ?? 'missing') === searchParams.status);
  rows.sort((x, y) => x.shifts.start_at.localeCompare(y.shifts.start_at));
  const qs = new URLSearchParams(Object.entries(searchParams).filter(([k, v]) => v && !['edit', 'download', 'msg'].includes(k)) as [string, string][]).toString();
  const pending = rows.filter((r) => r.t?.status === 'pending');
  const prev = new Date(from.getTime() - 7 * 86400000).toISOString().slice(0, 10), next = new Date(to).toISOString().slice(0, 10);

  return (
    <>
      <PageHead title="Timesheets" sub={`Week of ${fmtDay(from.toISOString())}. Hours come from check-ins, minus unpaid breaks.`} actions={
        <form action={exportWeek}><input type="hidden" name="week" value={week} /><Button variant="primary">Export approved to CSV</Button></form>} />
      {searchParams.download && (
        <div className="mb-4 rounded-xl bg-green-50 p-3 text-sm text-green-800">Export ready. <a className="font-semibold underline" href={`/api/export/${searchParams.download}`}>Download CSV</a></div>
      )}
      <form className="mb-4 flex flex-wrap items-end gap-2">
        <a href={`?week=${prev}`} className="grid min-h-[44px] place-items-center rounded-xl border border-stone-200 bg-white px-3 text-sm" aria-label="Previous week">Previous</a>
        <Input type="date" name="week" defaultValue={week} className="w-auto" aria-label="Week starting" />
        <a href={`?week=${next}`} className="grid min-h-[44px] place-items-center rounded-xl border border-stone-200 bg-white px-3 text-sm" aria-label="Next week">Next</a>
        <Select name="client" defaultValue={searchParams.client ?? ''} className="w-auto" aria-label="Client"><option value="">All clients</option>{(clients ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
        <Select name="worker" defaultValue={searchParams.worker ?? ''} className="w-auto" aria-label="Worker"><option value="">All workers</option>{(workers ?? []).map((w) => <option key={w.id} value={w.id}>{w.full_name}</option>)}</Select>
        <Select name="status" defaultValue={searchParams.status ?? ''} className="w-auto" aria-label="Status"><option value="">All statuses</option><option value="pending">Pending</option><option value="approved">Approved</option><option value="exported">Exported</option><option value="missing">No check-out</option></Select>
        <Button>Filter</Button>
      </form>
      {!rows.length ? <Empty>No shifts worked in this week.</Empty> : (
        <div>
          <form action={approveTimesheets} id="approve" className="mb-2 flex items-center justify-between">
            <input type="hidden" name="qs" value={qs} />
            <span className="text-sm text-stone-500">{rows.length} rows · {pending.length} pending</span>{pending.length > 0 && <Button size="sm" variant="primary">Approve selected</Button>}
          </form>
          <Table head={['', 'Worker', 'Client', 'Date', 'In', 'Out', 'Break', 'Hours', 'Status', '']}>
            {rows.map((r) => {
              const hours = r.t ? Number(r.t.hours) : r.a?.checked_in_at && r.a?.checked_out_at ? calcHours(r.a.checked_in_at, r.a.checked_out_at, r.shifts.unpaid_break_minutes) : 0;
              const editing = searchParams.edit === r.id;
              const s = lp(r.shifts.start_at);
              return (
                <tr key={r.id} className="align-top">
                  <td>{r.t?.status === 'pending' && <input type="checkbox" form="approve" name="ids" value={r.t.id} defaultChecked aria-label={`Approve ${r.profiles.full_name}`} className="mt-1 h-5 w-5 accent-stone-900" />}</td>
                  <td className="font-medium">{r.profiles.full_name}</td>
                  <td>{r.shifts.clients?.name}<span className="block text-xs text-stone-500">{r.shifts.title}</span></td>
                  <td className="whitespace-nowrap">{fmtDay(r.shifts.start_at)}<span className="block text-xs text-stone-500">{fmtTime(r.shifts.start_at)} to {fmtTime(r.shifts.end_at)}</span></td>
                  <td>{r.a?.checked_in_at ? fmtTime(r.a.checked_in_at) : <Tag status="declined">Missing</Tag>}</td>
                  <td>{r.a?.checked_out_at ? fmtTime(r.a.checked_out_at) : <Tag status="pending">Missing</Tag>}{r.a?.adjusted && <span className="block text-xs text-stone-500">Edited</span>}</td>
                  <td>{r.shifts.unpaid_break_minutes}m</td>
                  <td className="font-semibold">{hours.toFixed(2)}</td>
                  <td><Tag status={r.t?.status ?? 'invited'}>{r.t ? undefined : 'Open'}</Tag></td>
                  <td className="min-w-[90px]">
                    {r.t?.status !== 'exported' && (editing ? (
                      <div className="min-w-[260px]"><EditTimesForm bookingId={r.id} date={s.date} inT={r.a?.checked_in_at ? lp(r.a.checked_in_at).time : s.time} outT={r.a?.checked_out_at ? lp(r.a.checked_out_at).time : lp(r.shifts.end_at).time} /></div>
                    ) : <a href={`?${qs}${qs ? '&' : ''}edit=${r.id}`} className="text-sm font-medium underline underline-offset-4">Edit</a>)}
                  </td>
                </tr>
              );
            })}
          </Table>
        </div>
      )}
      <Card className="mt-6">
        <h2 className="mb-2 font-semibold">Export history</h2>
        {!batches?.length ? <p className="text-sm text-stone-500">No exports yet.</p> : batches.map((b) => (
          <div key={b.id} className="flex items-center justify-between border-b border-stone-100 py-2.5 last:border-0">
            <div><p className="font-medium">{b.label}</p><p className="text-xs text-stone-500">Week of {fmtDay(b.week_start)} · {b.row_count} rows · {fmtDay(b.created_at)}</p></div>
            <a href={`/api/export/${b.id}`} className="text-sm font-medium underline underline-offset-4">Download again</a>
          </div>
        ))}
      </Card>
    </>
  );
}
