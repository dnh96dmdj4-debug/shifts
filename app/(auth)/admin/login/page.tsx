import { AuthShell } from '@/components/auth/AuthShell';
import { LoginForm } from '@/components/auth/LoginForm';

export const metadata = { title: 'Admin login' };

export default function AdminLogin({ searchParams }: { searchParams: { next?: string } }) {
  return (
    <AuthShell title="Agency admin" sub="Sign in to manage shifts, workers and timesheets." back={{ href: '/', label: 'Back' }}>
      <LoginForm area="admin" next={searchParams.next} />
    </AuthShell>
  );
}
