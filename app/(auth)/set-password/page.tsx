'use client';
import { useFormState } from 'react-dom';
import { setNewPassword } from '@/lib/actions/auth';
import { AuthShell } from '@/components/auth/AuthShell';
import { Field, Input, Notice } from '@/components/ui';
import { SubmitButton } from '@/components/ui/SubmitButton';

export default function SetPassword() {
  const [state, action] = useFormState(setNewPassword, null);
  return (
    <AuthShell title="Set a new password" sub="Choose a password only you know. Use at least 10 characters.">
      <form action={action} className="grid gap-4">
        {state?.error && <Notice tone="error">{state.error}</Notice>}
        <Field label="New password"><Input name="password" type="password" autoComplete="new-password" minLength={10} required /></Field>
        <Field label="Confirm password"><Input name="confirm" type="password" autoComplete="new-password" minLength={10} required /></Field>
        <SubmitButton variant="primary" full pendingText="Saving">Save password</SubmitButton>
      </form>
    </AuthShell>
  );
}
