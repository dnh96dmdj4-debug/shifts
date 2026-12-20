import { NextResponse } from 'next/server';
import { getProfile } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { UUID } from '@/lib/validation/schemas';

/** Redirects to a signed URL valid for 60 seconds. RLS decides whether the caller may see the payslip. */
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const me = await getProfile();
  if (!me || !UUID.safeParse(params.id).success) return new NextResponse('Not found', { status: 404 });
  const { data } = await supabaseServer().from('payslips').select('file_path, agency_id').eq('id', params.id).maybeSingle();
  if (!data || data.agency_id !== me.agency_id) return new NextResponse('Not found', { status: 404 });
  const { data: signed } = await supabaseAdmin().storage.from('payslips').createSignedUrl(data.file_path, 60, { download: true });
  if (!signed) return new NextResponse('Not found', { status: 404 });
  return NextResponse.redirect(signed.signedUrl, { headers: { 'Cache-Control': 'no-store' } });
}
