import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { Card, Empty } from '@/components/ui';
import { fmtDate, gbp, weekStart } from '@/lib/format';

export const metadata = { title: 'Payslips' };

export default async function PayslipsPage() {
  const me = await requireRole('worker');
  const sb = supabaseServer();
  const ws = new Date(`${weekStart()}T00:00:00Z`);
  const we = new Date(ws.getTime() + 7 * 86400000);
  const [{ data: slips }, { data: week }] = await Promise.all([
    sb.from('payslips').select('id, period_start, period_end, gross, net').eq('worker_id', me.id).order('period_end', { ascending: false }),
    sb.from('shift_bookings').select('timesheets(hours, status), shifts!inner(pay_rate, start_at)')
      .eq('worker_id', me.id).eq('status', 'confirmed')
      .gte('shifts.start_at', ws.toISOString()).lt('shifts.start_at', we.toISOString()),
  ]);
  const total = (slips ?? []).reduce((a, p) => a + Number(p.net), 0);
  type W = { timesheets: { hours: number; status: string } | { hours: number; status: string }[] | null; shifts: { pay_rate: number } };
  const thisWeek = ((week ?? []) as unknown as W[]).reduce((a, r) => {
    const t = Array.isArray(r.timesheets) ? r.timesheets[0] : r.timesheets;
    return t && ['pending', 'approved'].includes(t.status) ? a + Number(t.hours) * Number(r.shifts.pay_rate) : a;
  }, 0);
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Payslips</h1>
      <div className="mb-6 grid grid-cols-2 gap-2.5">
        <Card><p className="text-xs text-stone-500">Total income</p><p className="mt-1 text-2xl font-semibold tracking-tight">{gbp(total)}</p><p className="text-[11px] text-stone-500">Net, from payslips</p></Card>
        <Card><p className="text-xs text-stone-500">This week</p><p className="mt-1 text-2xl font-semibold tracking-tight">{gbp(thisWeek)}</p><p className="text-[11px] text-stone-500">Estimate before tax</p></Card>
      </div>
      {!slips?.length ? <Empty>Your payslips will appear here when your agency uploads them.</Empty> : (
        <ul className="grid gap-2.5">
          {slips.map((p, i) => (
            <li key={p.id} className="item-in" style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}>
              <Card className="flex items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{fmtDate(p.period_start)} to {fmtDate(p.period_end)}</p>
                  <p className="text-sm text-stone-500">Net {gbp(p.net)} · Gross {gbp(p.gross)}</p>
                </div>
                <a href={`/api/payslips/${p.id}`} className="tap inline-flex min-h-[40px] items-center rounded-lg border border-stone-200 px-3 text-sm font-medium">Download</a>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
