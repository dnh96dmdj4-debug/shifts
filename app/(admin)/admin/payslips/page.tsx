import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { Card, Empty, PageHead, Table } from '@/components/ui';
import { BulkPayslipForm, PayslipForm } from '@/components/admin/forms';
import { fmtDate, fmtDay, gbp } from '@/lib/format';

export const metadata = { title: 'Payslips' };

export default async function Payslips() {
  await requireRole('admin');
  const sb = supabaseServer();
  const [{ data: slips }, { data: workers }] = await Promise.all([
    sb.from('payslips').select('id, period_start, period_end, gross, net, created_at, profiles!payslips_worker_id_fkey(full_name)').order('created_at', { ascending: false }).limit(100),
    sb.from('profiles').select('id, full_name').eq('role', 'worker').is('deleted_at', null).order('full_name'),
  ]);
  type P = { id: string; period_start: string; period_end: string; gross: number; net: number; created_at: string; profiles: { full_name: string } };
  return (
    <>
      <PageHead title="Payslips" sub="Workers get a notification with no amounts in it, and download through a link that expires after 60 seconds." />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div>
          {!slips?.length ? <Empty>No payslips uploaded yet.</Empty> : (
            <Table head={['Worker', 'Period', 'Gross', 'Net', 'Uploaded', '']}>
              {(slips as unknown as P[]).map((p) => (
                <tr key={p.id}><td className="font-medium">{p.profiles.full_name}</td><td className="whitespace-nowrap">{fmtDate(p.period_start)} to {fmtDate(p.period_end)}</td><td>{gbp(p.gross)}</td><td>{gbp(p.net)}</td><td className="whitespace-nowrap">{fmtDay(p.created_at)}</td>
                  <td><a href={`/api/payslips/${p.id}`} className="text-sm font-medium underline underline-offset-4">View</a></td></tr>
              ))}
            </Table>
          )}
        </div>
        <div className="grid content-start gap-5">
          <Card className="p-5"><h2 className="mb-3 font-semibold">Upload one payslip</h2><PayslipForm workers={workers ?? []} /></Card>
          <Card className="p-5"><h2 className="mb-3 font-semibold">Bulk upload</h2><BulkPayslipForm /></Card>
        </div>
      </div>
    </>
  );
}
