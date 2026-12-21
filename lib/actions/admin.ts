'use server';
import { randomBytes } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { requireRole } from '@/lib/server/auth';
import { notify } from '@/lib/server/notify';
import {
  UUID, clientSchema, newWorkerSchema, payslipSchema, setPasswordSchema, shiftSchema, supervisorSchema, timeEditSchema, workerCsvRow, workerSchema,
} from '@/lib/validation/schemas';
import { londonToIso, fmtDay, fmtTime, fmtDate, weekStart } from '@/lib/format';
import { calcHours } from '@/lib/hours';
import { toCsv, type ExportRow } from '@/lib/csv/export';

export type ActionState = { error?: string; ok?: string; rows?: { line: number; name: string; email: string; error?: string }[] } | null;
const go = (path: string, m?: string): never => redirect(m ? `${path}${path.includes('?') ? '&' : '?'}msg=${encodeURIComponent(m)}` : path);
const tempPassword = () => randomBytes(24).toString('base64url');

// ---------------------------------------------------------------- shifts
async function shiftFromForm(fd: FormData) {
  const p = shiftSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message } as const;
  const v = p.data;
  const start_at = londonToIso(v.date, v.start);
  let end_at = londonToIso(v.date, v.end);
  if (end_at <= start_at) end_at = new Date(new Date(end_at).getTime() + 86400000).toISOString(); // overnight shift
  return {
    row: {
      client_id: v.client_id, title: v.title, location: v.location || null, start_at, end_at,
      unpaid_break_minutes: v.unpaid_break_minutes, pay_rate: v.pay_rate, slots: v.slots,
      booking_mode: v.booking_mode, notes: v.notes || null,
    },
    publish: v.publish === '1',
  } as const;
}

export async function createShift(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireRole('admin');
  const r = await shiftFromForm(fd);
  if ('error' in r) return { error: r.error };
  const { data, error } = await supabaseServer().from('shifts')
    .insert({ ...r.row, agency_id: me.agency_id, status: r.publish ? 'published' : 'draft' }).select('id').single();
  if (error) return { error: 'Could not save the shift. Check the client and times.' };
  if (r.publish) await announceShift(data.id, me.agency_id!);
  revalidatePath('/admin/shifts');
  go(`/admin/shifts/${data.id}`, r.publish ? 'Shift published' : 'Draft saved');
  return null;
}

export async function updateShift(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireRole('admin');
  const id = UUID.parse(fd.get('id'));
  const r = await shiftFromForm(fd);
  if ('error' in r) return { error: r.error };
  const sb = supabaseServer();
  const { data: before } = await sb.from('shifts').select('status, start_at, end_at').eq('id', id).single();
  const { error } = await sb.from('shifts').update(r.row).eq('id', id);
  if (error) return { error: 'Could not save the shift.' };
  if (before?.status === 'published' && (before.start_at !== r.row.start_at || before.end_at !== r.row.end_at)) {
    await notifyBooked(id, 'shift_changed', 'Shift changed', `Your shift on ${fmtDay(r.row.start_at)} now runs ${fmtTime(r.row.start_at)} to ${fmtTime(r.row.end_at)}.`, `changed:${id}:${r.row.start_at}:${r.row.end_at}`);
  }
  void me;
  revalidatePath(`/admin/shifts/${id}`);
  go(`/admin/shifts/${id}`, 'Shift saved');
  return null;
}

export async function publishShift(fd: FormData) {
  const me = await requireRole('admin');
  const id = UUID.parse(fd.get('id'));
  await supabaseServer().from('shifts').update({ status: 'published' }).eq('id', id).eq('status', 'draft');
  await announceShift(id, me.agency_id!);
  revalidatePath('/admin/shifts');
  go(`/admin/shifts/${id}`, 'Shift published. Matching workers have been notified.');
}

export async function cancelShift(fd: FormData) {
  await requireRole('admin');
  const id = UUID.parse(fd.get('id'));
  await supabaseServer().from('shifts').update({ status: 'cancelled' }).eq('id', id);
  await notifyBooked(id, 'shift_cancelled', 'Shift cancelled', 'One of your shifts has been cancelled. Open Rota for details.', `cancelled:${id}`);
  revalidatePath('/admin/shifts');
  go(`/admin/shifts/${id}`, 'Shift cancelled. Booked workers have been told.');
}

export async function duplicateShift(fd: FormData) {
  const me = await requireRole('admin');
  const id = UUID.parse(fd.get('id'));
  const sb = supabaseServer();
  const { data: s } = await sb.from('shifts').select('*').eq('id', id).single();
  if (!s) go('/admin/shifts', 'Shift not found');
  const week = 7 * 86400000;
  const { data: copy } = await sb.from('shifts').insert({
    agency_id: me.agency_id, client_id: s.client_id, title: s.title, location: s.location,
    start_at: new Date(new Date(s.start_at).getTime() + week).toISOString(), end_at: new Date(new Date(s.end_at).getTime() + week).toISOString(),
    unpaid_break_minutes: s.unpaid_break_minutes, pay_rate: s.pay_rate, slots: s.slots, booking_mode: s.booking_mode, notes: s.notes, status: 'draft',
  }).select('id').single();
  go(`/admin/shifts/${copy!.id}`, 'Copied to the same time next week as a draft');
}

export async function decideBooking(fd: FormData) {
  await requireRole('admin');
  const id = UUID.parse(fd.get('booking_id'));
  const approve = fd.get('approve') === '1';
  const sb = supabaseServer();
  const { data: result, error } = await sb.rpc('decide_booking', { p_booking_id: id, p_approve: approve });
  const { data: b } = await sb.from('shift_bookings').select('worker_id, shift_id, shifts(start_at)').eq('id', id).single();
  if (!error && b) {
    const when = fmtDay((b.shifts as unknown as { start_at: string }).start_at);
    const title = result === 'confirmed' ? 'Booking confirmed' : result === 'waitlist' ? 'You are on the waitlist' : 'Booking not accepted';
    const body = result === 'confirmed' ? `You are booked for ${when}.` : result === 'waitlist' ? `The shift on ${when} is full. We will tell you if a place opens.` : `Your request for ${when} was not accepted this time.`;
    await notify([b.worker_id], { type: 'booking_' + result, title, body, url: '/shifts?tab=mine', dedupeKey: `decide:${id}:${result}` });
  }
  revalidatePath('/admin');
  go(b ? `/admin/shifts/${b.shift_id}` : '/admin', error ? 'Could not update the booking' : approve ? `Booking ${result}` : 'Booking declined');
}

export async function assignWorker(fd: FormData) {
  await requireRole('admin');
  const shift = UUID.parse(fd.get('shift_id'));
  const worker = UUID.safeParse(fd.get('worker_id'));
  if (!worker.success) go(`/admin/shifts/${shift}`, 'Choose a worker');
  const { data, error } = await supabaseServer().rpc('book_shift', { p_shift_id: shift, p_worker_id: worker.data });
  if (error) go(`/admin/shifts/${shift}`, error.message.includes('Overlaps') ? 'That worker already has an overlapping shift' : 'Could not assign the worker');
  await notify([worker.data!], { type: 'booking_assigned', title: 'You have a new shift', body: 'Your agency has booked you on a shift. Open Rota for details.', url: '/shifts?tab=mine', dedupeKey: `assign:${shift}:${worker.data}` });
  go(`/admin/shifts/${shift}`, data === 'confirmed' ? 'Worker assigned' : 'Shift is full. Worker added to waitlist.');
}

/** Notify active workers whose availability matches the shift's weekday and time of day. */
async function announceShift(shiftId: string, agencyId: string) {
  const db = supabaseAdmin();
  const { data: s } = await db.from('shifts').select('title, start_at, agency_id').eq('id', shiftId).single();
  if (!s || s.agency_id !== agencyId) return;
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short', hour: '2-digit', hour12: false }).formatToParts(new Date(s.start_at));
  const weekday = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(parts.find((p) => p.type === 'weekday')!.value) + 1;
  const hour = +parts.find((p) => p.type === 'hour')!.value;
  const period = hour >= 5 && hour < 12 ? 'morning' : hour >= 12 && hour < 18 ? 'afternoon' : 'night';
  const { data: av } = await db.from('availability').select('worker_id, profiles!inner(status)').eq('agency_id', agencyId).eq('weekday', weekday).eq('period', period).eq('profiles.status', 'active');
  const ids = [...new Set((av ?? []).map((a) => a.worker_id))];
  await notify(ids, { type: 'shift_published', title: 'New shift available', body: `${s.title} on ${fmtDay(s.start_at)} at ${fmtTime(s.start_at)}.`, url: `/shifts/${shiftId}`, dedupeKey: `published:${shiftId}` });
}

async function notifyBooked(shiftId: string, type: string, title: string, body: string, key: string) {
  const { data } = await supabaseAdmin().from('shift_bookings').select('worker_id').eq('shift_id', shiftId).in('status', ['confirmed', 'pending', 'waitlist']);
  await notify((data ?? []).map((b) => b.worker_id), { type, title, body, url: '/shifts?tab=mine', dedupeKey: key });
}

// ---------------------------------------------------------------- workers
async function createUser(agencyId: string, role: 'worker' | 'supervisor' | 'admin', v: { full_name: string; email: string; phone?: string; client_id?: string }, password?: string) {
  const db = supabaseAdmin();
  const { data, error } = await db.auth.admin.createUser({ email: v.email, password: password ?? tempPassword(), email_confirm: true });
  if (error || !data.user) return { error: error?.message.includes('already') ? 'An account with that email already exists.' : 'Could not create the account.' };
  const { error: pe } = await db.from('profiles').insert({
    id: data.user.id, agency_id: agencyId, role, full_name: v.full_name, email: v.email, phone: v.phone || null,
    client_id: v.client_id ?? null, status: password ? 'active' : 'invited', must_change_password: !password,
  });
  if (pe) { await db.auth.admin.deleteUser(data.user.id); return { error: 'Could not create the profile.' }; }
  if (role === 'worker') await db.from('worker_details').insert({ profile_id: data.user.id, agency_id: agencyId });
  return { id: data.user.id };
}

export async function addWorker(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireRole('admin');
  const p = newWorkerSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const { password, ...v } = p.data;
  const r = await createUser(me.agency_id!, 'worker', v, password);
  if ('error' in r) return { error: r.error };
  revalidatePath('/admin/workers');
  go(`/admin/workers/${r.id}`, `Worker added. They can sign in now with ${v.email} and the password you set.`);
  return null;
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; continue; }
    if (c === '"') q = true; else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

/** Step 1 previews (mode=preview), step 2 imports (mode=import). */
export async function importWorkers(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireRole('admin');
  const file = fd.get('file');
  const text = typeof fd.get('csv') === 'string' && fd.get('csv') ? String(fd.get('csv')) : file instanceof File ? await file.text() : '';
  if (!text || text.length > 500_000) return { error: 'Choose a CSV file under 500 KB.' };
  const rows = parseCsv(text.replace(/^\uFEFF/, ''));
  const head = rows[0]?.map((h) => h.trim().toLowerCase()) ?? [];
  const ix = { name: head.findIndex((h) => h === 'name' || h === 'full_name'), email: head.indexOf('email'), phone: head.indexOf('phone'), password: head.indexOf('password') };
  if (ix.name < 0 || ix.email < 0 || ix.password < 0) return { error: 'The first row must have the columns name, email, phone and password.' };
  const seen = new Set<string>();
  const checked = rows.slice(1, 501).map((r, i) => {
    const v = workerCsvRow.safeParse({ full_name: r[ix.name], email: r[ix.email], phone: ix.phone >= 0 ? r[ix.phone] : '', password: r[ix.password] ?? '' });
    const email = (r[ix.email] ?? '').trim().toLowerCase();
    const error = !v.success ? v.error.issues[0].message : seen.has(email) ? 'Duplicate email in file' : undefined;
    seen.add(email);
    return { line: i + 2, name: (r[ix.name] ?? '').trim(), email, phone: v.success ? v.data.phone : '', password: v.success ? v.data.password : '', error };
  });
  const safeRows = () => checked.map(({ password: _p, ...rest }) => rest); // never send passwords back to the browser
  if (fd.get('mode') !== 'import') return { rows: safeRows(), ok: text };
  let n = 0;
  for (const r of checked.filter((x) => !x.error)) {
    const res = await createUser(me.agency_id!, 'worker', { full_name: r.name, email: r.email, phone: r.phone }, r.password);
    if ('error' in res) { r.error = res.error; continue; }
    n++;
  }
  revalidatePath('/admin/workers');
  return { ok: `Imported ${n} worker${n === 1 ? '' : 's'}. They can sign in with their email and password.`, rows: safeRows().filter((r) => r.error) };
}

export async function updateWorker(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireRole('admin');
  const id = UUID.parse(fd.get('id'));
  const p = workerSchema.omit({ email: true }).safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const sb = supabaseServer();
  await sb.from('profiles').update({ full_name: p.data.full_name, phone: p.data.phone || null }).eq('id', id).eq('role', 'worker');
  await sb.from('worker_details').update({
    address: String(fd.get('address') ?? '').slice(0, 300) || null,
    date_of_birth: String(fd.get('date_of_birth') ?? '') || null,
    emergency_contact_name: String(fd.get('emergency_contact_name') ?? '').slice(0, 120) || null,
    emergency_contact_phone: String(fd.get('emergency_contact_phone') ?? '').slice(0, 30) || null,
    notes: String(fd.get('notes') ?? '').slice(0, 2000) || null,
  }).eq('profile_id', id);
  revalidatePath(`/admin/workers/${id}`);
  return { ok: 'Saved' };
}

export async function setUserStatus(fd: FormData) {
  const me = await requireRole('admin');
  const id = UUID.parse(fd.get('id'));
  const status = fd.get('status') === 'suspended' ? 'suspended' : 'active';
  const { data: p } = await supabaseServer().from('profiles').update({ status }).eq('id', id).neq('id', me.id).select('role').single();
  if (status === 'suspended' && p) await supabaseAdmin().auth.admin.signOut(id).catch(() => {}); // revoke sessions where supported
  if (status === 'suspended') await supabaseAdmin().from('push_subscriptions').delete().eq('profile_id', id);
  revalidatePath('/admin');
  go(String(fd.get('back') ?? '/admin/workers'), status === 'suspended' ? 'Suspended. They can no longer sign in or scan.' : 'Reactivated');
}

/** The agency sets a worker's password directly. The worker signs in with their email and this password. */
export async function setWorkerPassword(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireRole('admin');
  const p = setPasswordSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const { data: w } = await supabaseServer().from('profiles').select('id, status').eq('id', p.data.id).eq('role', 'worker').maybeSingle(); // RLS: own agency only
  if (!w) return { error: 'Worker not found' };
  const { error } = await supabaseAdmin().auth.admin.updateUserById(w.id, { password: p.data.password, email_confirm: true });
  if (error) return { error: 'Could not set the password. Try a longer one.' };
  await supabaseAdmin().from('profiles').update({ must_change_password: false, ...(w.status === 'invited' ? { status: 'active' } : {}) }).eq('id', w.id);
  revalidatePath(`/admin/workers/${w.id}`);
  return { ok: 'Password set. Give it to the worker.' };
}

export async function uploadPhoto(fd: FormData) {
  const me = await requireRole('admin');
  const id = UUID.parse(fd.get('id'));
  const file = fd.get('photo');
  if (!(file instanceof File) || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 3 * 1024 * 1024)
    go(`/admin/workers/${id}`, 'Choose a JPEG, PNG or WebP image up to 3 MB');
  const f = file as File;
  const { data: p } = await supabaseServer().from('profiles').select('id').eq('id', id).single(); // RLS: same agency only
  if (!p) go('/admin/workers', 'Worker not found');
  const path = `${me.agency_id}/${id}/photo`;
  await supabaseAdmin().storage.from('photos').upload(path, f, { upsert: true, contentType: f.type });
  await supabaseServer().from('profiles').update({ photo_path: path }).eq('id', id);
  go(`/admin/workers/${id}`, 'Photo updated');
}

// ---------------------------------------------------------------- clients and supervisors
export async function addClient(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireRole('admin');
  const p = clientSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  await supabaseServer().from('clients').insert({ ...p.data, address: p.data.address || null, agency_id: me.agency_id });
  revalidatePath('/admin/clients');
  return { ok: 'Client added' };
}

export async function toggleClient(fd: FormData) {
  await requireRole('admin');
  const id = UUID.parse(fd.get('id'));
  await supabaseServer().from('clients').update({ active: fd.get('active') === '1' }).eq('id', id);
  go('/admin/clients', 'Client updated');
}

export async function addSupervisor(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireRole('admin');
  const p = supervisorSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const { data: c } = await supabaseServer().from('clients').select('id').eq('id', p.data.client_id).single();
  if (!c) return { error: 'Choose a client' };
  const r = await createUser(me.agency_id!, 'supervisor', p.data, p.data.password);
  if ('error' in r) return { error: r.error };
  revalidatePath('/admin/clients');
  return { ok: 'Supervisor created. Share the email and PIN with them in person.' };
}

export async function resetSupervisorPin(fd: FormData) {
  await requireRole('admin');
  const id = UUID.parse(fd.get('id'));
  const pin = String(fd.get('password') ?? '');
  if (pin.length < 8) go('/admin/clients', 'Use at least 8 characters');
  const { data: p } = await supabaseServer().from('profiles').select('role').eq('id', id).single();
  if (p?.role !== 'supervisor') go('/admin/clients', 'Not found');
  await supabaseAdmin().auth.admin.updateUserById(id, { password: pin });
  go('/admin/clients', 'PIN reset');
}

// ---------------------------------------------------------------- timesheets
export async function approveTimesheets(fd: FormData) {
  const me = await requireRole('admin');
  const ids = fd.getAll('ids').map((x) => UUID.parse(x));
  if (ids.length) await supabaseServer().from('timesheets').update({ status: 'approved', approved_by: me.id, approved_at: new Date().toISOString() }).in('id', ids).eq('status', 'pending');
  revalidatePath('/admin/timesheets');
  go(`/admin/timesheets?${String(fd.get('qs') ?? '')}`, `${ids.length} approved`);
}

/** Edit check-in/out with a mandatory reason. The DB trigger writes both changes to audit_log. */
export async function editTimes(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireRole('admin');
  const p = timeEditSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const v = p.data;
  const sb = supabaseServer();
  const { data: b } = await sb.from('shift_bookings').select('id, shifts(unpaid_break_minutes), timesheets(status)').eq('id', v.booking_id).single();
  if (!b) return { error: 'Not found' };
  const ts = Array.isArray(b.timesheets) ? b.timesheets[0] : b.timesheets;
  if ((ts as { status?: string } | null)?.status === 'exported') return { error: 'This row has been exported and cannot be changed.' };
  const inAt = londonToIso(v.date, v.check_in);
  let outAt = londonToIso(v.date, v.check_out);
  if (outAt <= inAt) outAt = new Date(new Date(outAt).getTime() + 86400000).toISOString();
  const { data: ag } = await sb.from('agencies').select('rounding_minutes').eq('id', me.agency_id!).single();
  const hours = calcHours(inAt, outAt, (b.shifts as unknown as { unpaid_break_minutes: number }).unpaid_break_minutes, ag?.rounding_minutes ?? 0);
  // Write through the service role so the reason reaches the audit trigger in the same transaction.
  const db = supabaseAdmin();
  const { data: old } = await db.from('attendance').select('*').eq('booking_id', v.booking_id).maybeSingle();
  await db.from('attendance').upsert({ booking_id: v.booking_id, agency_id: me.agency_id, checked_in_at: inAt, checked_out_at: outAt, adjusted: true,
    checked_in_by: old?.checked_in_by ?? me.id, checked_out_by: old?.checked_out_by ?? me.id }, { onConflict: 'booking_id' });
  const { data: oldTs } = await db.from('timesheets').select('*').eq('booking_id', v.booking_id).maybeSingle();
  const { data: newTs } = await db.from('timesheets').upsert({ booking_id: v.booking_id, agency_id: me.agency_id, hours, status: 'pending' }, { onConflict: 'booking_id' }).select('*').single();
  await db.from('audit_log').insert({ agency_id: me.agency_id, actor_id: me.id, action: 'edit_times', table_name: 'attendance', record_id: old?.id ?? null, reason: v.reason,
    before: { attendance: old, timesheet: oldTs }, after: { checked_in_at: inAt, checked_out_at: outAt, timesheet: newTs } });
  revalidatePath('/admin/timesheets');
  return { ok: `Saved. ${hours.toFixed(2)} hours, back to pending.` };
}

export async function exportWeek(fd: FormData) {
  const me = await requireRole('admin');
  const week = String(fd.get('week') ?? weekStart());
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) go('/admin/timesheets', 'Choose a week');
  const from = new Date(`${week}T00:00:00Z`), to = new Date(from.getTime() + 7 * 86400000);
  const sb = supabaseServer();
  const { data } = await sb.from('timesheets')
    .select('id, hours, shift_bookings!inner(profiles!shift_bookings_worker_id_fkey(full_name, email), attendance(checked_in_at, checked_out_at), shifts!inner(title, start_at, end_at, unpaid_break_minutes, pay_rate, clients(name)))')
    .eq('status', 'approved').gte('shift_bookings.shifts.start_at', from.toISOString()).lt('shift_bookings.shifts.start_at', to.toISOString());
  type R = { id: string; hours: number; shift_bookings: { profiles: { full_name: string; email: string }; attendance: { checked_in_at: string; checked_out_at: string } | { checked_in_at: string; checked_out_at: string }[];
    shifts: { title: string; start_at: string; end_at: string; unpaid_break_minutes: number; pay_rate: number; clients: { name: string } } } };
  const rows = (data ?? []) as unknown as R[];
  if (!rows.length) go(`/admin/timesheets?week=${week}`, 'No approved rows to export for that week');
  const out: ExportRow[] = rows.map((r) => {
    const b = r.shift_bookings, s = b.shifts, a = Array.isArray(b.attendance) ? b.attendance[0] : b.attendance;
    return {
      worker_name: b.profiles.full_name, worker_email: b.profiles.email, client: s.clients?.name ?? '', shift_title: s.title,
      shift_date: fmtDate(s.start_at), scheduled_start: fmtTime(s.start_at), scheduled_end: fmtTime(s.end_at),
      checked_in: a?.checked_in_at ? `${fmtDate(a.checked_in_at)} ${fmtTime(a.checked_in_at)}` : '',
      checked_out: a?.checked_out_at ? `${fmtDate(a.checked_out_at)} ${fmtTime(a.checked_out_at)}` : '',
      unpaid_break_minutes: s.unpaid_break_minutes, total_hours: Number(r.hours).toFixed(2), pay_rate: Number(s.pay_rate).toFixed(2),
    };
  });
  const { count } = await sb.from('export_batches').select('id', { count: 'exact', head: true });
  const { data: batch } = await sb.from('export_batches').insert({
    agency_id: me.agency_id, label: `EXP-${String((count ?? 0) + 1).padStart(4, '0')}`, week_start: week, row_count: out.length, csv: toCsv(out), created_by: me.id,
  }).select('id').single();
  // Only rows still 'approved' are marked, so a second click cannot export them twice.
  await sb.from('timesheets').update({ status: 'exported', exported_at: new Date().toISOString(), export_batch_id: batch!.id }).in('id', rows.map((r) => r.id)).eq('status', 'approved');
  revalidatePath('/admin/timesheets');
  go(`/admin/timesheets?week=${week}&download=${batch!.id}`, `Exported ${out.length} rows`);
}

// ---------------------------------------------------------------- payslips
export async function uploadPayslip(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireRole('admin');
  const p = payslipSchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const file = fd.get('file');
  if (!(file instanceof File) || file.type !== 'application/pdf' || file.size > 5 * 1024 * 1024) return { error: 'Choose a PDF up to 5 MB' };
  const head = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (String.fromCharCode(...head) !== '%PDF-') return { error: 'That file is not a valid PDF' };
  const err = await savePayslip(me.agency_id!, me.id, p.data, file);
  if (err) return { error: err };
  revalidatePath('/admin/payslips');
  return { ok: 'Payslip uploaded. The worker has been notified.' };
}

async function savePayslip(agencyId: string, adminId: string, v: { worker_id: string; period_start: string; period_end: string; gross: number; net: number }, file: File) {
  const { data: w } = await supabaseServer().from('profiles').select('id').eq('id', v.worker_id).eq('role', 'worker').maybeSingle();
  if (!w) return 'Worker not found';
  const safeName = `${v.period_start}_${v.period_end}_${randomBytes(4).toString('hex')}.pdf`;
  const path = `${agencyId}/${v.worker_id}/${safeName}`;
  const { error } = await supabaseAdmin().storage.from('payslips').upload(path, file, { contentType: 'application/pdf' });
  if (error) return 'Upload failed';
  await supabaseServer().from('payslips').insert({ ...v, agency_id: agencyId, file_path: path, uploaded_by: adminId });
  await notify([v.worker_id], { type: 'payslip', title: 'New payslip available', body: 'A new payslip is ready in Rota.', url: '/payslips', dedupeKey: `payslip:${path}` });
  return null;
}

/** Bulk: files named by a pattern. Preview first, then save the confirmed rows. */
export async function bulkPayslips(_: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireRole('admin');
  const files = fd.getAll('files').filter((f): f is File => f instanceof File && f.size > 0);
  const pattern = String(fd.get('pattern') ?? 'email');
  const base = payslipSchema.omit({ worker_id: true, gross: true, net: true }).safeParse(Object.fromEntries(fd));
  if (!base.success) return { error: 'Enter the pay period' };
  if (!files.length) return { error: 'Choose PDF files' };
  const { data: workers } = await supabaseServer().from('profiles').select('id, full_name, email').eq('role', 'worker');
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9@.]+/g, '');
  const match = (fname: string) => {
    const stem = norm(fname.replace(/\.pdf$/i, ''));
    return (workers ?? []).find((w) => pattern === 'email' ? stem.includes(norm(w.email ?? '#')) : stem.includes(norm(w.full_name)));
  };
  const rows = files.map((f, i) => {
    const w = match(f.name);
    const gross = Number(fd.get(`gross_${i}`)), net = Number(fd.get(`net_${i}`));
    return { line: i, name: f.name, email: w ? `${w.full_name} (${w.email})` : '', worker_id: w?.id, gross, net,
      error: !w ? 'No matching worker' : f.type !== 'application/pdf' || f.size > 5 * 1024 * 1024 ? 'Not a PDF up to 5 MB' : undefined };
  });
  if (fd.get('mode') !== 'save') return { rows };
  let n = 0;
  for (const [i, r] of rows.entries()) {
    if (r.error || !r.worker_id || !(r.gross >= 0) || !(r.net >= 0)) continue;
    const err = await savePayslip(me.agency_id!, me.id, { worker_id: r.worker_id, period_start: base.data.period_start, period_end: base.data.period_end, gross: r.gross, net: r.net }, files[i]);
    if (!err) n++;
  }
  revalidatePath('/admin/payslips');
  return { ok: `Saved ${n} payslip${n === 1 ? '' : 's'}.` };
}

// ---------------------------------------------------------------- settings and GDPR
export async function saveSettings(fd: FormData) {
  const me = await requireRole('admin');
  const rounding = Number(fd.get('rounding_minutes'));
  const cutoff = Number(fd.get('cancel_cutoff_hours'));
  const retention = Number(fd.get('retention_months'));
  if (![0, 5, 6, 10, 15, 30].includes(rounding) || !(cutoff >= 0 && cutoff <= 168) || !(retention >= 12 && retention <= 120)) go('/admin/settings', 'Check the values');
  await supabaseServer().from('agencies').update({ rounding_minutes: rounding, cancel_cutoff_hours: cutoff, retention_months: retention }).eq('id', me.agency_id!);
  go('/admin/settings', 'Settings saved');
}

/** UK GDPR erasure: soft delete, remove personal fields, files and sign-in. Timesheets and payslip records are kept for the retention period. */
export async function eraseWorker(fd: FormData) {
  const me = await requireRole('admin');
  const id = UUID.parse(fd.get('id'));
  if (fd.get('confirm') !== 'ERASE') go(`/admin/workers/${id}`, 'Type ERASE to confirm');
  const { data: p } = await supabaseServer().from('profiles').select('id, photo_path').eq('id', id).eq('role', 'worker').single();
  if (!p) go('/admin/workers', 'Not found');
  const db = supabaseAdmin();
  if (p!.photo_path) await db.storage.from('photos').remove([p!.photo_path]);
  await db.from('worker_details').update({ address: null, date_of_birth: null, emergency_contact_name: null, emergency_contact_phone: null, notes: null }).eq('profile_id', id);
  await db.from('availability').delete().eq('worker_id', id);
  await db.from('push_subscriptions').delete().eq('profile_id', id);
  await db.from('notifications').delete().eq('profile_id', id);
  await db.from('profiles').update({ full_name: 'Erased worker', email: null, phone: null, photo_path: null, status: 'suspended', deleted_at: new Date().toISOString() }).eq('id', id);
  await db.auth.admin.updateUserById(id, { email: `erased+${id}@invalid.rota`, ban_duration: '876000h' });
  await db.from('audit_log').insert({ agency_id: me.agency_id, actor_id: me.id, action: 'gdpr_erase', table_name: 'profiles', record_id: id });
  go('/admin/workers', 'Personal data erased');
}
