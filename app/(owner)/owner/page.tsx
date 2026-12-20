import { requireRole } from '@/lib/server/auth';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { Button, Card, PageHead, Table, Tag } from '@/components/ui';
import { AgencyForm } from '@/components/admin/AgencyForm';
import { setAgencyActive } from '@/lib/actions/owner';
import { signOut } from '@/lib/actions/auth';
import { Logo } from '@/components/auth/AuthShell';

export const metadata = { title: 'Platform owner' };

/** Owner sees agency names and counts only, never agency personal data. */
export default async function Owner() {
  await requireRole('owner');
  const db = supabaseAdmin();
  const { data: agencies } = await db.from('agencies').select('id, name, slug, active, created_at').order('created_at', { ascending: false });
  return (
    <main className="mx-auto max-w-5xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between"><Logo /><form action={signOut}><Button size="sm" variant="ghost">Sign out</Button></form></div>
      <PageHead title="Agencies" sub="Create agencies and invite their first admin. You never see or set passwords." />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Table head={['Agency', 'Slug', 'Status', '']}>
          {(agencies ?? []).map((a) => (
            <tr key={a.id}><td className="font-medium">{a.name}</td><td>{a.slug}</td><td><Tag status={a.active ? 'active' : 'suspended'} /></td>
              <td><form action={setAgencyActive}><input type="hidden" name="id" value={a.id} /><input type="hidden" name="active" value={a.active ? '0' : '1'} /><Button size="sm">{a.active ? 'Deactivate' : 'Activate'}</Button></form></td></tr>
          ))}
        </Table>
        <Card className="p-5"><h2 className="mb-4 font-semibold">New agency</h2><AgencyForm /></Card>
      </div>
    </main>
  );
}
