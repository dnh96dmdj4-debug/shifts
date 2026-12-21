import Link from 'next/link';
import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { Avatar, Button, Card, Field, Input } from '@/components/ui';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { InstallHelp } from '@/components/pwa/InstallHelp';
import { PushToggle } from '@/components/pwa/PushToggle';
import { signOut } from '@/lib/actions/auth';
import { savePrefs } from '@/lib/actions/worker';

export const metadata = { title: 'Profile' };

export default async function ProfilePage() {
  const me = await requireRole('worker');
  const { data: prefs } = await supabaseServer().from('notification_preferences').select('*').eq('profile_id', me.id).maybeSingle();
  const photo = me.photo_path ? (await supabaseAdmin().storage.from('photos').createSignedUrl(me.photo_path, 300)).data?.signedUrl : null;
  return (
    <div className="grid gap-4">
      <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
      <Card className="flex items-center gap-4">
        <Avatar name={me.full_name} src={photo} size={60} />
        <div><p className="font-semibold">{me.full_name}</p><p className="text-sm text-stone-500">{me.email}</p><p className="text-sm text-stone-500">{me.phone}</p></div>
      </Card>
      <p className="-mt-2 text-xs text-stone-500">To change your name, phone or photo, contact your agency.</p>

      <Card className="grid gap-3"><h2 className="font-semibold">Phone alerts</h2><PushToggle vapidKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? ''} /></Card>

      <Card>
        <h2 className="mb-3 font-semibold">Notification settings</h2>
        <form action={savePrefs} className="grid gap-3">
          <label className="flex min-h-[44px] items-center justify-between text-[15px]">Phone alerts<input type="checkbox" name="push_enabled" defaultChecked={prefs?.push_enabled ?? true} className="h-5 w-5 accent-stone-900" /></label>
          <label className="flex min-h-[44px] items-center justify-between text-[15px]">Emails<input type="checkbox" name="email_enabled" defaultChecked={prefs?.email_enabled ?? true} className="h-5 w-5 accent-stone-900" /></label>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Quiet from"><Input type="time" name="quiet_start" defaultValue={prefs?.quiet_start?.slice(0, 5) ?? ''} /></Field>
            <Field label="Quiet until"><Input type="time" name="quiet_end" defaultValue={prefs?.quiet_end?.slice(0, 5) ?? ''} /></Field>
          </div>
          <SubmitButton>Save settings</SubmitButton>
        </form>
      </Card>

      <Card className="grid gap-3"><h2 className="font-semibold">Install the app</h2><InstallHelp /></Card>

      <Card className="grid gap-1">
        <Link href="/set-password" className="flex min-h-[44px] items-center font-medium">Change password</Link>
        <Link href="/privacy" className="flex min-h-[44px] items-center font-medium">Privacy and your data</Link>
      </Card>
      <form action={signOut}><Button full>Sign out</Button></form>
    </div>
  );
}
