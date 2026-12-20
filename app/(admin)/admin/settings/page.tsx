import { requireRole } from '@/lib/server/auth';
import { supabaseServer } from '@/lib/supabase/server';
import { Card, Field, Input, PageHead, Select } from '@/components/ui';
import { SubmitButton } from '@/components/ui/SubmitButton';
import { saveSettings } from '@/lib/actions/admin';

export const metadata = { title: 'Settings' };

export default async function Settings() {
  const me = await requireRole('admin');
  const { data: a } = await supabaseServer().from('agencies').select('*').eq('id', me.agency_id!).single();
  return (
    <>
      <PageHead title="Settings" />
      <Card className="max-w-lg p-5">
        <form action={saveSettings} className="grid gap-4">
          <Field label="Round worked hours to"><Select name="rounding_minutes" defaultValue={String(a?.rounding_minutes ?? 0)}>
            {[0, 5, 6, 10, 15, 30].map((m) => <option key={m} value={m}>{m === 0 ? 'No rounding' : `Nearest ${m} minutes`}</option>)}</Select></Field>
          <Field label="Workers can cancel up to (hours before start)"><Input type="number" name="cancel_cutoff_hours" min={0} max={168} defaultValue={a?.cancel_cutoff_hours ?? 24} /></Field>
          <Field label="Keep timesheet and payslip records for (months)" hint="UK guidance for payroll records is at least 3 years after the tax year."><Input type="number" name="retention_months" min={12} max={120} defaultValue={a?.retention_months ?? 72} /></Field>
          <SubmitButton variant="primary">Save settings</SubmitButton>
        </form>
      </Card>
    </>
  );
}
