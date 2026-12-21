'use client';
import { useFormState } from 'react-dom';
import { createShift, updateShift, type ActionState } from '@/lib/actions/admin';
import { Field, Input, Notice, Select, Textarea } from '@/components/ui';
import { SubmitButton } from '@/components/ui/SubmitButton';

export type ShiftDefaults = { id?: string; client_id?: string; title?: string; location?: string; date?: string; start?: string; end?: string;
  unpaid_break_minutes?: number; pay_rate?: number; slots?: number; booking_mode?: string; notes?: string; status?: string };

export function ShiftForm({ clients, d = {} }: { clients: { id: string; name: string }[]; d?: ShiftDefaults }) {
  const [state, action] = useFormState<ActionState, FormData>(d.id ? updateShift : createShift, null);
  return (
    <form action={action} className="grid gap-4">
      {d.id && <input type="hidden" name="id" value={d.id} />}
      {state?.error && <Notice tone="error">{state.error}</Notice>}
      <Field label="Client">
        <Select name="client_id" defaultValue={d.client_id} required>
          <option value="">Choose a client</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title"><Input name="title" defaultValue={d.title} placeholder="Warehouse operative" required /></Field>
        <Field label="Location"><Input name="location" defaultValue={d.location} placeholder="Gate 3, loading bay" /></Field>
        <Field label="Date"><Input type="date" name="date" defaultValue={d.date} required /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start"><Input type="time" name="start" defaultValue={d.start ?? '09:00'} required /></Field>
          <Field label="End" hint="Earlier than start means overnight"><Input type="time" name="end" defaultValue={d.end ?? '17:00'} required /></Field>
        </div>
        <Field label="Unpaid break (minutes)"><Input type="number" name="unpaid_break_minutes" min={0} max={240} defaultValue={d.unpaid_break_minutes ?? 30} /></Field>
        <Field label="Pay rate (£ per hour)"><Input type="number" name="pay_rate" min={0} step="0.01" defaultValue={d.pay_rate ?? 12.21} required /></Field>
        <Field label="Number of places"><Input type="number" name="slots" min={1} max={500} defaultValue={d.slots ?? 1} required /></Field>
        <Field label="Booking">
          <Select name="booking_mode" defaultValue={d.booking_mode ?? 'instant'}>
            <option value="instant">Instant, first come first served</option>
            <option value="approval">Workers request, I approve</option>
          </Select>
        </Field>
      </div>
      <Field label="Notes for workers"><Textarea name="notes" defaultValue={d.notes} placeholder="Dress code, parking, who to ask for" /></Field>
      <div className="flex flex-wrap justify-end gap-2">
        {!d.id && <SubmitButton name="publish" value="0">Save draft</SubmitButton>}
        {!d.id ? <SubmitButton name="publish" value="1" variant="primary">Publish shift</SubmitButton> : <SubmitButton variant="primary">Save changes</SubmitButton>}
      </div>
    </form>
  );
}
