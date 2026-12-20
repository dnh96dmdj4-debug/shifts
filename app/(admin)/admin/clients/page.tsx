import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { Button, Card, Empty, Input, PageHead, Table, Tag } from '@/components/ui';
import { ClientForm, SupervisorForm } from '@/components/admin/forms';
import { resetSupervisorPin, setUserStatus, toggleClient } from '@/lib/actions/admin';

export const metadata = { title: 'Clients and supervisors' };

export default async function Clients() {
  await requireRole('admin');
  const sb = supabaseServer();
  const [{ data: clients }, { data: sups }] = await Promise.all([
    sb.from('clients').select('id, name, address, active').order('name'),
    sb.from('profiles').select('id, full_name, email, status, client_id, clients(name)').eq('role', 'supervisor').order('full_name'),
  ]);
  type S = { id: string; full_name: string; email: string; status: string; clients: { name: string } | null };
  return (
    <>
      <PageHead title="Clients and supervisors" sub="Each supervisor can only confirm attendance at their own client site." />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-5">
          {!clients?.length ? <Empty>No clients yet.</Empty> : (
            <Table head={['Client', 'Address', 'Status', '']}>
              {clients.map((c) => (
                <tr key={c.id}><td className="font-medium">{c.name}</td><td>{c.address}</td><td><Tag status={c.active ? 'active' : 'cancelled'}>{c.active ? 'Active' : 'Inactive'}</Tag></td>
                  <td><form action={toggleClient}><input type="hidden" name="id" value={c.id} /><input type="hidden" name="active" value={c.active ? '0' : '1'} /><Button size="sm">{c.active ? 'Deactivate' : 'Activate'}</Button></form></td></tr>
              ))}
            </Table>
          )}
          {!!sups?.length && (
            <Table head={['Supervisor', 'Client', 'Status', '']}>
              {(sups as unknown as S[]).map((s) => (
                <tr key={s.id} className="align-top">
                  <td className="font-medium">{s.full_name}<span className="block text-xs font-normal text-stone-500">{s.email}</span></td>
                  <td>{s.clients?.name}</td>
                  <td><Tag status={s.status} /></td>
                  <td className="min-w-[220px]">
                    <div className="grid gap-2">
                      <form action={setUserStatus}><input type="hidden" name="id" value={s.id} /><input type="hidden" name="back" value="/admin/clients" /><input type="hidden" name="status" value={s.status === 'suspended' ? 'active' : 'suspended'} />
                        <Button size="sm" variant={s.status === 'suspended' ? 'primary' : 'danger'}>{s.status === 'suspended' ? 'Reactivate' : 'Suspend'}</Button></form>
                      <form action={resetSupervisorPin} className="flex gap-1.5"><input type="hidden" name="id" value={s.id} /><Input name="password" type="password" minLength={8} placeholder="New PIN" className="min-h-[36px] text-sm" aria-label="New PIN" autoComplete="new-password" /><Button size="sm">Reset</Button></form>
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </div>
        <div className="grid content-start gap-5">
          <Card className="p-5"><h2 className="mb-3 font-semibold">Add client</h2><ClientForm /></Card>
          <Card className="p-5"><h2 className="mb-3 font-semibold">Add supervisor</h2>{clients?.length ? <SupervisorForm clients={clients.filter((c) => c.active)} /> : <p className="text-sm text-stone-500">Add a client first.</p>}</Card>
        </div>
      </div>
    </>
  );
}
