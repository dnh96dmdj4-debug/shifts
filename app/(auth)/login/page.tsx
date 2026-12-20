import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AuthShell } from '@/components/auth/AuthShell';
import { LoginForm } from '@/components/auth/LoginForm';
import { supabaseServer } from '@/lib/supabase/server';

export const metadata = { title: 'Worker login' };

export default async function WorkerLogin({ searchParams }: { searchParams: { agency?: string; next?: string } }) {
  const slug = searchParams.agency ?? '';
  if (!slug) redirect('/agency');
  const { data } = await supabaseServer().from('agencies_public').select('name').eq('slug', slug).maybeSingle();
  if (!data) redirect('/agency?change=1');
  return (
    <AuthShell
      title="Sign in"
      sub={<>Signing in to <b className="font-semibold text-stone-800">{data.name}</b>. <Link href="/agency?change=1" className="underline underline-offset-4">Change</Link></>}
      back={{ href: '/', label: 'Back' }}
    >
      <LoginForm area="worker" agency={slug} next={searchParams.next} />
    </AuthShell>
  );
}
