import Link from 'next/link';
import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { Avatar, Button, ButtonLink, Empty, Input, PageHead, Select, Table, Tag } from '@/components/ui';

export const metadata = { title: 'Workers' };

export default async function Workers({ searchParams }: { searchParams: { q?: string; status?: string } }) {
  await requireRole('admin');
  let q = supabaseServer().from('profiles').select('id, full_name, email, phone, status, photo_path').eq('role', 'worker').is('deleted_at', null).order('full_name').limit(500);
  if (searchParams.status && ['active', 'invited', 'suspended'].includes(searchParams.status)) q = q.eq('status', searchParams.status);
  if (searchParams.q) { const t = searchParams.q.replace(/[%,()]/g, '').slice(0, 60); q = q.or(`full_name.ilike.%${t}%,email.ilike.%${t}%,phone.ilike.%${t}%`); }
  const { data } = await q;
  const paths = (data ?? []).map((w) => w.photo_path).filter((p): p is string => !!p);
  const signed = paths.length ? (await supabaseAdmin().storage.from('photos').createSignedUrls(paths, 300)).data ?? [] : [];
  const photo = new Map(signed.map((s) => [s.path, s.signedUrl]));
  return (
    <>
      <PageHead title="Workers" sub={`${data?.length ?? 0} people · you set each worker's login`} actions={<><ButtonLink href="/admin/workers/import">Import CSV</ButtonLink><ButtonLink href="/admin/workers/new" variant="primary">Add worker</ButtonLink></>} />
      <form className="mb-4 flex flex-wrap gap-2">
        <Input name="q" defaultValue={searchParams.q} placeholder="Search name, email or phone" className="max-w-xs" aria-label="Search" />
        <Select name="status" defaultValue={searchParams.status ?? ''} className="w-auto" aria-label="Status"><option value="">All statuses</option><option value="active">Active</option><option value="invited">Invited</option><option value="suspended">Suspended</option></Select>
        <Button>Search</Button>
      </form>
      {!data?.length ? <Empty>No workers found.</Empty> : (
        <Table head={['Name', 'Phone', 'Status']}>
          {data.map((w) => (
            <tr key={w.id} className="hover:bg-stone-50">
              <td><Link href={`/admin/workers/${w.id}`} className="flex items-center gap-3"><Avatar name={w.full_name} src={w.photo_path ? photo.get(w.photo_path) : null} /><span><span className="block font-medium">{w.full_name}</span><span className="text-xs text-stone-500">{w.email}</span></span></Link></td>
              <td className="whitespace-nowrap">{w.phone}</td>
              <td><Tag status={w.status} /></td>
            </tr>
          ))}
        </Table>
      )}
    </>
  );
}
