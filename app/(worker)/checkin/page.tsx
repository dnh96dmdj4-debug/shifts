import { requireRole } from '@/lib/server/auth';
import { nextCheckin } from '@/lib/server/checkin';
import { Card, Empty, Tag } from '@/components/ui';
import { LiveQr } from '@/components/worker/LiveQr';
import { fmtDay, fmtTime } from '@/lib/format';

export const metadata = { title: 'Check in' };
export const dynamic = 'force-dynamic';

export default async function CheckinPage() {
  const me = await requireRole('worker');
  const next = await nextCheckin(me.id);
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold tracking-tight">Check in</h1>
      {!next ? (
        <Empty>Your code appears here from 2 hours before your next shift starts.</Empty>
      ) : (
        <div className="grid gap-4">
          <Card>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{next.shift.title}</p>
                <p className="text-sm text-stone-500">{next.shift.clients?.name} · {fmtDay(next.shift.start_at)} {fmtTime(next.shift.start_at)} to {fmtTime(next.shift.end_at)}</p>
              </div>
              <Tag status="exported">Check {next.type}</Tag>
            </div>
            {next.checkedInAt && <p className="mt-3 rounded-xl bg-green-50 px-3 py-2 text-sm text-green-800">Checked in at {fmtTime(next.checkedInAt)}</p>}
          </Card>
          <LiveQr type={next.type} />
          <p className="text-center text-sm text-stone-500">Show this code to the site supervisor. Keep your screen bright.</p>
        </div>
      )}
    </>
  );
}
