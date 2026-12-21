import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { Button, Card, Empty } from '@/components/ui';
import { fmtDay, fmtTime } from '@/lib/format';
import { markAllRead } from '@/lib/actions/worker';

export const metadata = { title: 'Notifications' };

export default async function NotificationsPage() {
  const me = await requireRole('worker');
  const { data } = await supabaseServer().from('notifications').select('*').eq('profile_id', me.id).order('created_at', { ascending: false }).limit(50);
  const unread = (data ?? []).some((n) => !n.read_at);
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
        {unread && <form action={markAllRead}><Button size="sm">Mark all read</Button></form>}
      </div>
      {!data?.length ? <Empty>No notifications yet.</Empty> : (
        <ul className="grid gap-2">
          {data.map((n, i) => (
            <li key={n.id} className="item-in" style={{ animationDelay: `${Math.min(i, 8) * 35}ms` }}>
              <Card className={n.read_at ? 'opacity-70' : ''}>
                <div className="flex items-start gap-3">
                  {!n.read_at && <span className="mt-2 h-2 w-2 flex-none rounded-full bg-stone-900" aria-label="Unread" />}
                  <div><p className="font-semibold">{n.title}</p><p className="text-sm text-stone-600">{n.body}</p><p className="mt-1 text-xs text-stone-500">{fmtDay(n.created_at)} {fmtTime(n.created_at)}</p></div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
