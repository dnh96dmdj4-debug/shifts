import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { AvailabilityGrid } from '@/components/worker/AvailabilityGrid';

export const metadata = { title: 'Availability' };

export default async function AvailabilityPage() {
  const me = await requireRole('worker');
  const { data } = await supabaseServer().from('availability').select('weekday, period').eq('worker_id', me.id);
  return (
    <>
      <h1 className="text-2xl font-semibold tracking-tight">Availability</h1>
      <p className="mb-5 mt-1 text-sm text-stone-500">Tap the times you can usually work. We use this to tell you about shifts that suit you.</p>
      <AvailabilityGrid initial={(data ?? []).map((a) => `${a.weekday}-${a.period}`)} />
    </>
  );
}
