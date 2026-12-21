import { requireRole } from '@/lib/server/auth';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { Avatar, Button, Card, Notice } from '@/components/ui';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { Logo } from '@/components/auth/AuthShell';
import { GpsField } from '@/components/supervisor/GpsField';
import { checkScan, confirmScan } from '@/lib/actions/scan';
import { signOut } from '@/lib/actions/auth';
import { fmtDay, fmtTime } from '@/lib/format';

export const metadata = { title: 'Confirm attendance' };
export const dynamic = 'force-dynamic';

export default async function ScanPage({ searchParams }: { searchParams: { t?: string; done?: string; at?: string; name?: string } }) {
  const me = await requireRole('supervisor');
  const { data: client } = await supabaseAdmin().from('clients').select('name').eq('id', me.client_id!).maybeSingle();
  const check = searchParams.t ? await checkScan(searchParams.t, me.client_id!, me.agency_id!) : null;

  return (
    <main className="safe-top mx-auto flex min-h-dvh max-w-md flex-col px-5 pb-8 pt-5">
      <header className="mb-6 flex items-center justify-between">
        <Logo />
        <div className="text-right text-xs text-stone-500"><p className="font-medium text-stone-800">{client?.name}</p><p>{me.full_name}</p></div>
      </header>

      {searchParams.done ? (
        <div className="grid gap-4">
          <Card className="py-8 text-center">
            <div className="pop-in mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-green-100 text-green-800">
              <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path className="draw-check" d="M5 12l5 5 9-10" /></svg>
            </div>
            <h1 className="text-xl font-semibold">Check {searchParams.done === 'out' ? 'out' : 'in'} recorded</h1>
            <p className="mt-1 text-stone-500">{searchParams.name} · {searchParams.at ? fmtTime(searchParams.at) : ''}</p>
          </Card>
          <p className="text-center text-sm text-stone-500">Scan the next worker with your phone camera.</p>
        </div>
      ) : !check ? (
        <Card className="py-10 text-center">
          <h1 className="text-xl font-semibold">Ready to scan</h1>
          <p className="mx-auto mt-2 max-w-[30ch] text-stone-500">Open your phone camera and point it at the worker&apos;s code. This page opens to confirm.</p>
        </Card>
      ) : !check.ok ? (
        <Notice tone="error">{check.error}</Notice>
      ) : (
        <div className="grid gap-4">
          <p className="text-sm text-stone-500">Check the photo matches the person in front of you.</p>
          <Card className="py-6 text-center">
            <div className="mx-auto mb-3 w-fit"><Avatar name={check.worker.name} src={check.worker.photo} size={96} /></div>
            <h1 className="text-xl font-semibold">{check.worker.name}</h1>
            <p className="text-stone-500">{check.shift.title}</p>
            <p className="text-sm text-stone-500">{fmtDay(check.shift.start_at)} · {fmtTime(check.shift.start_at)} to {fmtTime(check.shift.end_at)}</p>
          </Card>
          {check.already ? (
            <Notice tone="success">Already checked {check.type} at {fmtTime(check.already)}. Nothing more to do.</Notice>
          ) : (
            <form action={confirmScan}>
              <input type="hidden" name="t" value={searchParams.t} />
              <GpsField />
              <SubmitButton variant="primary" full pendingText="Saving" className="min-h-[56px] text-base">Confirm check {check.type}</SubmitButton>
            </form>
          )}
        </div>
      )}
      <form action={signOut} className="mt-auto pt-10"><Button variant="ghost" full>Sign out</Button></form>
    </main>
  );
}
