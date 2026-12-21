'use client';
import { useFormState } from 'react-dom';
import { useState } from 'react';
import {
  addClient, addSupervisor, addWorker, bulkPayslips, editTimes, importWorkers, setWorkerPassword, updateWorker, uploadPayslip, type ActionState,
} from '@/lib/actions/admin';
import { Field, Input, Notice, Select, Table, Textarea, Tag } from '@/components/ui';
import { SubmitButton } from '@/components/ui/SubmitButton';

const Msg = ({ s }: { s: ActionState }) => (s?.error ? <Notice tone="error">{s.error}</Notice> : s?.ok && !s.rows ? <Notice tone="success">{s.ok}</Notice> : null);

export function AddWorkerForm() {
  const [s, a] = useFormState(addWorker, null);
  return (
    <form action={a} className="grid gap-4">
      <Msg s={s} />
      <Field label="Full name"><Input name="full_name" required autoComplete="off" /></Field>
      <Field label="Email" hint="The worker signs in with this email."><Input name="email" type="email" required autoComplete="off" /></Field>
      <Field label="Phone"><Input name="phone" type="tel" /></Field>
      <Field label="Password" hint="At least 8 characters. Give it to the worker with their email."><Input name="password" type="text" minLength={8} required autoComplete="new-password" spellCheck={false} /></Field>
      <SubmitButton variant="primary" pendingText="Adding">Add worker</SubmitButton>
    </form>
  );
}

export function EditWorkerForm({ w }: { w: { id: string; full_name: string; phone: string | null; address: string | null; date_of_birth: string | null; emergency_contact_name: string | null; emergency_contact_phone: string | null; notes: string | null } }) {
  const [s, a] = useFormState(updateWorker, null);
  return (
    <form action={a} className="grid gap-4">
      <input type="hidden" name="id" value={w.id} />
      <Msg s={s} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name"><Input name="full_name" defaultValue={w.full_name} required /></Field>
        <Field label="Phone"><Input name="phone" defaultValue={w.phone ?? ''} /></Field>
        <Field label="Address"><Input name="address" defaultValue={w.address ?? ''} /></Field>
        <Field label="Date of birth"><Input type="date" name="date_of_birth" defaultValue={w.date_of_birth ?? ''} /></Field>
        <Field label="Emergency contact"><Input name="emergency_contact_name" defaultValue={w.emergency_contact_name ?? ''} /></Field>
        <Field label="Emergency contact phone"><Input name="emergency_contact_phone" defaultValue={w.emergency_contact_phone ?? ''} /></Field>
      </div>
      <Field label="Notes (only admins see these)"><Textarea name="notes" defaultValue={w.notes ?? ''} /></Field>
      <div><SubmitButton variant="primary">Save</SubmitButton></div>
    </form>
  );
}

export function ImportWorkersForm() {
  const [s, a] = useFormState(importWorkers, null);
  const preview = s?.rows && s.ok && !s.ok.startsWith('Imported');
  return (
    <div className="grid gap-4">
      <Msg s={s} />
      {s?.ok?.startsWith('Imported') && <Notice tone="success">{s.ok}</Notice>}
      <form action={a} className="grid gap-4">
        {preview ? <input type="hidden" name="csv" value={s!.ok} /> : (
          <Field label="CSV file" hint="Columns: name, email, phone, password (8+ characters). Up to 500 rows. Delete the file after importing."><Input type="file" name="file" accept=".csv,text/csv" required /></Field>
        )}
        <input type="hidden" name="mode" value={preview ? 'import' : 'preview'} />
        <div className="flex gap-2"><SubmitButton variant="primary" pendingText="Working">{preview ? `Import ${s!.rows!.filter((r) => !r.error).length} workers` : 'Preview'}</SubmitButton></div>
      </form>
      {s?.rows && s.rows.length > 0 && (
        <Table head={['Line', 'Name', 'Email', 'Result']}>
          {s.rows.map((r) => (
            <tr key={r.line}><td>{r.line}</td><td>{r.name}</td><td>{r.email}</td><td>{r.error ? <Tag status="declined">{r.error}</Tag> : <Tag status="confirmed">Ready</Tag>}</td></tr>
          ))}
        </Table>
      )}
    </div>
  );
}

export function SetPasswordForm({ id }: { id: string }) {
  const [s, a] = useFormState(setWorkerPassword, null);
  return (
    <form action={a} className="grid gap-2">
      <input type="hidden" name="id" value={id} />
      <Msg s={s} />
      <Field label="New password" hint="At least 8 characters. The worker signs in with their email and this password.">
        <Input name="password" type="text" minLength={8} required autoComplete="new-password" spellCheck={false} />
      </Field>
      <SubmitButton size="sm" variant="primary" pendingText="Saving">Set password</SubmitButton>
    </form>
  );
}

export function ClientForm() {
  const [s, a] = useFormState(addClient, null);
  return (
    <form action={a} className="grid gap-3">
      <Msg s={s} />
      <Field label="Client name"><Input name="name" required /></Field>
      <Field label="Address"><Input name="address" /></Field>
      <SubmitButton variant="primary">Add client</SubmitButton>
    </form>
  );
}

export function SupervisorForm({ clients }: { clients: { id: string; name: string }[] }) {
  const [s, a] = useFormState(addSupervisor, null);
  return (
    <form action={a} className="grid gap-3">
      <Msg s={s} />
      <Field label="Full name"><Input name="full_name" required /></Field>
      <Field label="Email (used to sign in)"><Input name="email" type="email" required /></Field>
      <Field label="Client site"><Select name="client_id" required defaultValue=""><option value="" disabled>Choose</option>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></Field>
      <Field label="PIN or password" hint="At least 8 characters. Give it to them in person."><Input name="password" type="password" minLength={8} required autoComplete="new-password" /></Field>
      <SubmitButton variant="primary">Create supervisor</SubmitButton>
    </form>
  );
}

export function EditTimesForm({ bookingId, date, inT, outT }: { bookingId: string; date: string; inT: string; outT: string }) {
  const [s, a] = useFormState(editTimes, null);
  return (
    <form action={a} className="grid gap-2 rounded-xl bg-stone-50 p-3">
      <input type="hidden" name="booking_id" value={bookingId} />
      <input type="hidden" name="date" value={date} />
      <Msg s={s} />
      <div className="grid grid-cols-2 gap-2">
        <Field label="Check in"><Input type="time" name="check_in" defaultValue={inT} required /></Field>
        <Field label="Check out"><Input type="time" name="check_out" defaultValue={outT} required /></Field>
      </div>
      <Field label="Reason (saved in the audit log)"><Input name="reason" required minLength={5} placeholder="Forgot to scan out, confirmed by site" /></Field>
      <SubmitButton size="sm" variant="primary">Save change</SubmitButton>
    </form>
  );
}

export function PayslipForm({ workers }: { workers: { id: string; full_name: string }[] }) {
  const [s, a] = useFormState(uploadPayslip, null);
  return (
    <form action={a} className="grid gap-3">
      <Msg s={s} />
      <Field label="Worker"><Select name="worker_id" required defaultValue=""><option value="" disabled>Choose</option>{workers.map((w) => <option key={w.id} value={w.id}>{w.full_name}</option>)}</Select></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Period start"><Input type="date" name="period_start" required /></Field>
        <Field label="Period end"><Input type="date" name="period_end" required /></Field>
        <Field label="Gross (£)"><Input type="number" step="0.01" min={0} name="gross" required /></Field>
        <Field label="Net (£)"><Input type="number" step="0.01" min={0} name="net" required /></Field>
      </div>
      <Field label="PDF (up to 5 MB)"><Input type="file" name="file" accept="application/pdf" required /></Field>
      <SubmitButton variant="primary" pendingText="Uploading">Upload payslip</SubmitButton>
    </form>
  );
}

export function BulkPayslipForm() {
  const [s, a] = useFormState(bulkPayslips, null);
  const [files, setFiles] = useState<string[]>([]);
  return (
    <form action={a} className="grid gap-3">
      <Msg s={s} />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Period start"><Input type="date" name="period_start" required /></Field>
        <Field label="Period end"><Input type="date" name="period_end" required /></Field>
      </div>
      <Field label="Match files by"><Select name="pattern" defaultValue="email"><option value="email">Worker email in file name</option><option value="name">Worker full name in file name</option></Select></Field>
      <Field label="PDF files"><Input type="file" name="files" multiple accept="application/pdf" required onChange={(e) => setFiles([...(e.target.files ?? [])].map((f) => f.name))} /></Field>
      {s?.rows && (
        <Table head={['File', 'Worker', 'Gross', 'Net']}>
          {s.rows.map((r) => (
            <tr key={r.line}>
              <td className="max-w-[180px] truncate">{r.name}</td>
              <td>{r.error ? <Tag status="declined">{r.error}</Tag> : r.email}</td>
              <td><Input name={`gross_${r.line}`} type="number" step="0.01" min={0} className="min-w-[90px]" required={!r.error} disabled={!!r.error} /></td>
              <td><Input name={`net_${r.line}`} type="number" step="0.01" min={0} className="min-w-[90px]" required={!r.error} disabled={!!r.error} /></td>
            </tr>
          ))}
        </Table>
      )}
      <input type="hidden" name="mode" value={s?.rows ? 'save' : 'preview'} />
      <p className="text-xs text-stone-500">{s?.rows ? 'Check each match and enter amounts, then save. Keep the same files selected.' : `${files.length} file${files.length === 1 ? '' : 's'} selected. Preview matches before saving.`}</p>
      <SubmitButton variant="primary" pendingText="Working">{s?.rows ? 'Save payslips' : 'Preview matches'}</SubmitButton>
    </form>
  );
}
