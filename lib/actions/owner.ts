'use server';
import { revalidatePath } from 'next/cache';
import { randomBytes } from 'node:crypto';
import { requireRole } from '@/lib/server/auth';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { agencySchema } from '@/lib/validation/schemas';
import { sendPasswordLink } from '@/lib/actions/auth';

export type OwnerState = { error?: string; ok?: string } | null;

/** Creates an agency and its first admin. The admin sets their own password from the invite email. */
export async function createAgency(_: OwnerState, fd: FormData): Promise<OwnerState> {
  await requireRole('owner');
  const p = agencySchema.safeParse(Object.fromEntries(fd));
  if (!p.success) return { error: p.error.issues[0].message };
  const v = p.data;
  const db = supabaseAdmin();
  const { data: ag, error } = await db.from('agencies').insert({ name: v.name, slug: v.slug, timezone: v.timezone }).select('id').single();
  if (error) return { error: error.code === '23505' ? 'That slug is taken' : 'Could not create the agency' };

  const logo = fd.get('logo');
  if (logo instanceof File && logo.size > 0) {
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(logo.type) || logo.size > 1024 * 1024) return { error: 'Logo must be PNG, JPEG or WebP up to 1 MB. Agency created without a logo.' };
    const path = `${ag.id}/logo`;
    await db.storage.from('logos').upload(path, logo, { upsert: true, contentType: logo.type });
    await db.from('agencies').update({ logo_path: path }).eq('id', ag.id);
  }
  const { data: u, error: ue } = await db.auth.admin.createUser({ email: v.admin_email, password: randomBytes(24).toString('base64url'), email_confirm: true });
  if (ue || !u.user) return { error: 'Agency created, but the admin account could not be created. That email may already be in use.' };
  await db.from('profiles').insert({ id: u.user.id, agency_id: ag.id, role: 'admin', full_name: v.admin_name, email: v.admin_email, status: 'invited', must_change_password: true });
  await sendPasswordLink(v.admin_email, 'invite').catch(() => {});
  revalidatePath('/owner');
  return { ok: `${v.name} created. An invite has been sent to ${v.admin_email}.` };
}

export async function setAgencyActive(fd: FormData) {
  await requireRole('owner');
  const id = String(fd.get('id'));
  await supabaseAdmin().from('agencies').update({ active: fd.get('active') === '1' }).eq('id', id);
  revalidatePath('/owner');
}
