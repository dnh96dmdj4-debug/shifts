'use client';
import { useFormState } from 'react-dom';
import { createAgency } from '@/lib/actions/owner';
import { Field, Input, Notice } from '@/components/ui';
import { SubmitButton } from '@/components/ui/SubmitButton';

export function AgencyForm() {
  const [s, a] = useFormState(createAgency, null);
  return (
    <form action={a} className="grid gap-4">
      {s?.error && <Notice tone="error">{s.error}</Notice>}
      {s?.ok && <Notice tone="success">{s.ok}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Agency name"><Input name="name" required /></Field>
        <Field label="Slug" hint="Lowercase, used in links"><Input name="slug" required pattern="[a-z0-9-]{2,60}" /></Field>
        <Field label="Timezone"><Input name="timezone" defaultValue="Europe/London" /></Field>
        <Field label="Logo (optional)"><Input type="file" name="logo" accept="image/png,image/jpeg,image/webp" /></Field>
        <Field label="First admin name"><Input name="admin_name" required /></Field>
        <Field label="First admin email" hint="They set their own password from the invite"><Input name="admin_email" type="email" required /></Field>
      </div>
      <SubmitButton variant="primary" pendingText="Creating">Create agency</SubmitButton>
    </form>
  );
}
