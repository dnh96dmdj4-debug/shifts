import { AuthShell } from '@/components/auth/AuthShell';
import { signOut } from '@/lib/actions/auth';
import { Button } from '@/components/ui';

export default function Suspended() {
  return (
    <AuthShell title="Account paused" sub="Your account is not active right now. Contact your agency if you think this is a mistake.">
      <form action={signOut}><Button full>Sign out</Button></form>
    </AuthShell>
  );
}
