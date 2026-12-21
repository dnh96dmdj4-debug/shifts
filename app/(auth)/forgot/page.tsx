'use client';
import { useFormState } from 'react-dom';
import { requestReset } from '@/lib/actions/auth';
import { AuthShell } from '@/components/auth/AuthShell';
import { Field, Input, Notice } from '@/components/ui';
import { SubmitButton } from '@/components/ui/SubmitButton';

export default function Forgot() {
  const [state, action] = useFormState(requestReset, null);
  return (
    <AuthShell title="Reset your password" sub="We will email you a link to set a new one." back={{ href: '/', label: 'Back' }}>
      <form action={action} className="grid gap-4">
        {state?.error && <Notice tone="error">{state.error}</Notice>}
        {state?.ok && <Notice tone="success">{state.ok}</Notice>}
        <Field label="Email"><Input name="email" type="email" autoComplete="email" required /></Field>
        <SubmitButton variant="primary" full>Send link</SubmitButton>
      </form>
    </AuthShell>
  );
}
