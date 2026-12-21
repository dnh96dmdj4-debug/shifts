import { notFound } from 'next/navigation';
import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { Avatar, Button, ButtonLink, Card, Input, PageHead, Table, Tag } from '@/components/ui';
import { EditWorkerForm, SetPasswordForm } from '@/components/admin/forms';
import { eraseWorker, setUserStatus, uploadPhoto } from '@/lib/actions/admin';
import { UUID } from '@/lib/validation/schemas';
import { fmtDay, fmtTime } from '@/lib/format';

export default async function WorkerDetail({ params }: { params: { id: string } }) {
  await requireRole('admin');
  if (!UUID.safeParse(params.id).success) notFound();
  const sb = supabaseServer();
  const { data: w } = await sb.from('profiles').select('*, worker_details(*)').eq('id', params.id).eq('role', 'worker').maybeSingle();
  if (!w) notFound();
  const { data: bookings } = await sb.from('shift_bookings').select('id, status, shifts(title, start_at, clients(name))').eq('worker_id', w.id).order('booked_at', { ascending: false }).limit(20);
  const photo = w.photo_path ? (await supabaseAdmin().storage.from('photos').createSignedUrl(w.photo_path, 300)).data?.signedUrl : null;
  const d = (Array.isArray(w.worker_details) ? w.worker_details[0] : w.worker_details) ?? {};
  const id = <input type="hidden" name="id" value={w.id} />;
  type B = { id: string; status: string; shifts: { title: string; start_at: string; clients: { name: string } | null } };
  return (
    <>
      <ButtonLink href="/admin/workers" variant="ghost" size="sm" className="-ml-2 mb-2">Workers</ButtonLink>
      <PageHead title={w.full_name} sub={w.email ?? ''} actions={<>
        <Tag status={w.status} />
        <form action={setUserStatus}>{id}<input type="hidden" name="back" value={`/admin/workers/${w.id}`} /><input type="hidden" name="status" value={w.status === 'suspended' ? 'active' : 'suspended'} />
          <Button size="sm" variant={w.status === 'suspended' ? 'primary' : 'danger'}>{w.status === 'suspended' ? 'Reactivate' : 'Suspend'}</Button></form>
      </>} />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <Card className="p-5"><EditWorkerForm w={{ id: w.id, full_name: w.full_name, phone: w.phone, address: d.address ?? null, date_of_birth: d.date_of_birth ?? null, emergency_contact_name: d.emergency_contact_name ?? null, emergency_contact_phone: d.emergency_contact_phone ?? null, notes: d.notes ?? null }} /></Card>
        <div className="grid content-start gap-4">
          <Card className="grid gap-2">
            <h2 className="font-semibold">Login</h2>
            <p className="text-sm text-stone-600">Email: <b className="font-medium text-stone-900">{w.email}</b></p>
            <SetPasswordForm id={w.id} />
          </Card>
          <Card className="grid gap-3">
            <div className="flex items-center gap-3"><Avatar name={w.full_name} src={photo} size={64} /><p className="text-sm text-stone-500">Supervisors see this photo when they check the worker in.</p></div>
            <form action={uploadPhoto} className="grid gap-2">{id}<Input type="file" name="photo" accept="image/jpeg,image/png,image/webp" required /><Button size="sm">Upload photo</Button></form>
          </Card>
          <Card>
            <h2 className="mb-2 font-semibold">Recent bookings</h2>
            {!bookings?.length ? <p className="text-sm text-stone-500">None yet.</p> : (
              <Table head={['Shift', 'Date', 'Status']}>
                {(bookings as unknown as B[]).map((b) => <tr key={b.id}><td>{b.shifts.title}<span className="block text-xs text-stone-500">{b.shifts.clients?.name}</span></td><td className="whitespace-nowrap">{fmtDay(b.shifts.start_at)} {fmtTime(b.shifts.start_at)}</td><td><Tag status={b.status} /></td></tr>)}
              </Table>
            )}
          </Card>
          <Card className="grid gap-2 border-red-200">
            <h2 className="font-semibold">Data requests (UK GDPR)</h2>
            <a href={`/api/gdpr/${w.id}`} className="text-sm font-medium underline underline-offset-4">Download all data held about this worker</a>
            <form action={eraseWorker} className="grid gap-2">{id}
              <p className="text-xs text-stone-500">Erasing removes their personal details, photo and sign-in. Timesheets and payslip records are kept for your retention period. Type ERASE to confirm.</p>
              <Input name="confirm" placeholder="ERASE" aria-label="Type ERASE to confirm" />
              <Button size="sm" variant="danger">Erase personal data</Button>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
