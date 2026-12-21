'use client';
import Link from 'next/link';
import { useFormState } from 'react-dom';
import { signIn } from '@/lib/actions/auth';
import { Field, Input, Notice } from '@/components/ui';
import { SubmitButton } from '@/components/ui/SubmitButton';

export function LoginForm({ area, agency = '', next = '' }: { area: 'worker' | 'admin' | 'supervisor'; agency?: string; next?: string }) {
  const [state, action] = useFormState(signIn, null);
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="area" value={area} />
      <input type="hidden" name="agency" value={agency} />
      <input type="hidden" name="next" value={next} />
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="Email"><Input name="email" type="email" autoComplete="username" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} required /></Field>
      <Field label="Password"><Input name="password" type="password" autoComplete="current-password" required /></Field>
      <SubmitButton variant="primary" full pendingText="Signing in">Sign in</SubmitButton>
      {area === 'admin' ? (
        <Link href="/forgot" className="text-center text-sm font-medium text-stone-600 underline-offset-4 hover:underline">Forgot password</Link>
      ) : (
        <p className="text-center text-sm text-stone-500">Forgotten your password? Ask your agency to set a new one.</p>
      )}
    </form>
  );
}
