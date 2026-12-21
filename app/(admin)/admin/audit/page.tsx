import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { Empty, PageHead, Table } from '@/components/ui';
import { fmtDateTime } from '@/lib/format';

export const metadata = { title: 'Audit log' };

export default async function Audit() {
  await requireRole('admin');
  const sb = supabaseServer();
  const { data } = await sb.from('audit_log').select('id, action, table_name, record_id, reason, actor_id, created_at, before, after').order('created_at', { ascending: false }).limit(200);
  const actors = [...new Set((data ?? []).map((r) => r.actor_id).filter(Boolean))] as string[];
  const { data: people } = actors.length ? await sb.from('profiles').select('id, full_name').in('id', actors) : { data: [] };
  const name = new Map((people ?? []).map((p) => [p.id, p.full_name]));
  return (
    <>
      <PageHead title="Audit log" sub="Every change to attendance, timesheets and payslips, and every manual time edit with its reason." />
      {!data?.length ? <Empty>Nothing recorded yet.</Empty> : (
        <Table head={['When', 'Who', 'What', 'Reason', 'Details']}>
          {data.map((r) => (
            <tr key={r.id} className="align-top">
              <td className="whitespace-nowrap">{fmtDateTime(r.created_at)}</td>
              <td>{r.actor_id ? name.get(r.actor_id) ?? 'Staff' : 'System'}</td>
              <td>{r.action.replace(/_/g, ' ')} · {r.table_name}</td>
              <td>{r.reason ?? '-'}</td>
              <td><details><summary className="cursor-pointer text-sm underline">Show</summary><pre className="mt-2 max-w-md overflow-auto rounded bg-stone-50 p-2 text-[11px]">{JSON.stringify({ before: r.before, after: r.after }, null, 2)}</pre></details></td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
