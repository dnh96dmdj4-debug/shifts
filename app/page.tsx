import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/auth/AuthShell';
import { HashSession } from '@/components/auth/HashSession';
import { getProfile, HOME } from '@/lib/server/auth';

export default async function Home({ searchParams }: { searchParams: { code?: string; token_hash?: string; type?: string } }) {
  // Password reset and invite links can land here if the app URL is not in Supabase's redirect list.
  // Pass them on so the user reaches the set-password page instead of the home screen.
  if (searchParams.code) redirect(`/auth/callback?code=${encodeURIComponent(searchParams.code)}&next=/set-password`);
  if (searchParams.token_hash && searchParams.type)
    redirect(`/auth/confirm?token_hash=${encodeURIComponent(searchParams.token_hash)}&type=${encodeURIComponent(searchParams.type)}&next=/set-password`);
  const p = await getProfile().catch(() => null);
  if (p && p.status !== 'suspended') redirect(p.must_change_password ? '/set-password' : HOME[p.role]);
  return (
    <main className="safe-top flex min-h-dvh flex-col bg-stone-900 text-stone-50">
      <HashSession />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-8 pt-6">
        <Logo dark />
        <div className="mt-auto pt-16">
          <h1 className="text-[40px] font-semibold leading-[1.05] tracking-tight">Your shifts,<br />without the group chat.</h1>
          <p className="mt-4 text-stone-400">Book shifts, check in with a code and see your payslips, all in one place.</p>
        </div>
        <div className="mt-10 grid gap-3">
          <Link href="/agency" className="grid min-h-[52px] place-items-center rounded-xl bg-stone-50 font-semibold text-stone-900">Worker login</Link>
          <Link href="/admin/login" className="grid min-h-[52px] place-items-center rounded-xl border border-stone-700 font-semibold">Agency admin login</Link>
          <Link href="/supervisor/login" className="mt-2 text-center text-sm text-stone-400 underline-offset-4 hover:underline">Site supervisor</Link>
        </div>
      </div>
    </main>
  );
}
