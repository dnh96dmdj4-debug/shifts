import { AuthShell } from '@/components/auth/AuthShell';
import { ButtonLink } from '@/components/ui';

export default function NotFound() {
  return <AuthShell title="Page not found" sub="The page you asked for does not exist or you do not have access."><ButtonLink href="/" variant="primary" full>Go home</ButtonLink></AuthShell>;
}
