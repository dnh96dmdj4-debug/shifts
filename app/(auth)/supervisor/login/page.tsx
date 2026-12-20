import { AuthShell } from '@/components/auth/AuthShell';
import { LoginForm } from '@/components/auth/LoginForm';

export const metadata = { title: 'Supervisor login' };

export default function SupervisorLogin({ searchParams }: { searchParams: { next?: string } }) {
  return (
    <AuthShell title="Site supervisor" sub="Sign in once on this phone. You will stay signed in to confirm check-ins." back={{ href: '/', label: 'Back' }}>
      <LoginForm area="supervisor" next={searchParams.next} />
    </AuthShell>
  );
}
