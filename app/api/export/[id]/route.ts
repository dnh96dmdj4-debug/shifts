import { NextResponse } from 'next/server';
import { getProfile } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { UUID } from '@/lib/validation/schemas';

/** Download (or re-download) an export batch. */
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const me = await getProfile();
  if (!me || me.role !== 'admin' || !UUID.safeParse(params.id).success) return new NextResponse('Not found', { status: 404 });
  const { data } = await supabaseServer().from('export_batches').select('label, week_start, csv').eq('id', params.id).maybeSingle();
  if (!data) return new NextResponse('Not found', { status: 404 });
  return new NextResponse(data.csv, {
    headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="timesheets-${data.week_start}-${data.label}.csv"`, 'Cache-Control': 'no-store' },
  });
}
