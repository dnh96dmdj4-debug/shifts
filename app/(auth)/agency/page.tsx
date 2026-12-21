import { AuthShell } from '@/components/auth/AuthShell';
import { AgencyPicker } from '@/components/auth/AgencyPicker';
import { supabaseServer } from '@/lib/supabase/server';
import { SUPABASE_URL } from '@/lib/env';

export const metadata = { title: 'Choose your agency' };

export default async function AgencyPage({ searchParams }: { searchParams: { change?: string; next?: string } }) {
  const { data } = await supabaseServer().from('agencies_public').select('name, slug, logo_path').order('name');
  const agencies = (data ?? []).map((a) => ({
    name: a.name as string,
    slug: a.slug as string,
    logo: a.logo_path ? `${SUPABASE_URL}/storage/v1/object/public/logos/${a.logo_path}` : null,
  }));
  return (
    <AuthShell title="Choose your agency" sub="Pick the agency you work for." back={{ href: '/', label: 'Back' }}>
      <AgencyPicker agencies={agencies} skipRemembered={!searchParams.change} next={searchParams.next ?? ''} />
    </AuthShell>
  );
}
