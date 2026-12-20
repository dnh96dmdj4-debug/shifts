import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { Card, Empty, PageHead, ButtonLink } from '@/components/ui';
import { ShiftForm } from '@/components/admin/ShiftForm';

export const metadata = { title: 'New shift' };

export default async function NewShift() {
  await requireRole('admin');
  const { data: clients } = await supabaseServer().from('clients').select('id, name').eq('active', true).order('name');
  return (
    <>
      <PageHead title="New shift" />
      {!clients?.length ? <Empty>Add a client first. <ButtonLink href="/admin/clients" size="sm">Go to clients</ButtonLink></Empty> : (
        <Card className="max-w-3xl p-5"><ShiftForm clients={clients} /></Card>
      )}
    </>
  );
}
