import Link from 'next/link';
import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { ButtonLink, Empty, PageHead, Table, Tag, Tabs } from '@/components/ui';
import { fmtDay, fmtTime, gbp } from '@/lib/format';

export const metadata = { title: 'Shifts' };

export default async function ShiftsAdmin({ searchParams }: { searchParams: { view?: string } }) {
  await requireRole('admin');
  const past = searchParams.view === 'past';
  const now = new Date().toISOString();
  const q = supabaseServer().from('shifts').select('id, title, start_at, end_at, pay_rate, slots, booking_mode, status, clients(name), shift_bookings(status)');
  const { data } = await (past ? q.lt('start_at', now).order('start_at', { ascending: false }) : q.gte('start_at', now).order('start_at')).limit(200);
  type S = { id: string; title: string; start_at: string; end_at: string; pay_rate: number; slots: number; booking_mode: string; status: string; clients: { name: string } | null; shift_bookings: { status: string }[] };
  const rows = (data ?? []) as unknown as S[];
  return (
    <>
      <PageHead title="Shifts" sub="Publish a shift and workers who are free get an alert." actions={<ButtonLink href="/admin/shifts/new" variant="primary">New shift</ButtonLink>} />
      <div className="mb-4"><Tabs items={[{ href: '/admin/shifts', label: 'Upcoming' }, { href: '/admin/shifts?view=past', label: 'Past' }]} current={past ? '/admin/shifts?view=past' : '/admin/shifts'} /></div>
      {!rows.length ? <Empty>No shifts yet. Create your first one.</Empty> : (
        <Table head={['Date', 'Shift', 'Client', 'Time', 'Rate', 'Filled', 'Requests', 'Status']}>
          {rows.map((s) => {
            const conf = s.shift_bookings.filter((b) => b.status === 'confirmed').length;
            const req = s.shift_bookings.filter((b) => b.status === 'pending').length;
            return (
              <tr key={s.id} className="hover:bg-stone-50">
                <td className="whitespace-nowrap">{fmtDay(s.start_at)}</td>
                <td><Link href={`/admin/shifts/${s.id}`} className="font-medium hover:underline">{s.title}</Link></td>
                <td>{s.clients?.name}</td>
                <td className="whitespace-nowrap">{fmtTime(s.start_at)} to {fmtTime(s.end_at)}</td>
                <td>{gbp(s.pay_rate)}</td>
                <td>{conf} / {s.slots}</td>
                <td>{req ? <Tag status="pending">{req}</Tag> : '-'}</td>
                <td><Tag status={s.status} /></td>
              </tr>
            );
          })}
        </Table>
      )}
    </>
  );
}
