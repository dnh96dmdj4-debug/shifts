'use server';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { emailSchema, loginSchema, passwordSchema } from '@/lib/validation/schemas';
import { limited } from '@/lib/server/ratelimit';
import { sendEmail } from '@/lib/server/notify';
import { APP_URL } from '@/lib/env';
import { HOME } from '@/lib/server/auth';

export type FormState = { error?: string; ok?: string; fields?: Record<string, string> } | null;
const GENERIC = 'Check your agency, email and password.';
const safeNext = (n: string) => (n.startsWith('/') && !n.startsWith('//') ? n : '');

export async function signIn(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: GENERIC };
  const { email, password, agency, area, next } = parsed.data;
  if (await limited('login', 8, 15 * 60, email)) return { error: 'Too many attempts. Wait 15 minutes and try again.' };

  const sb = supabaseServer();
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error || !data.user) return { error: area === 'worker' ? GENERIC : 'Check your email and password.' };

  const db = supabaseAdmin();
  const { data: p } = await db.from('profiles').select('role, status, must_change_password, agency_id, agencies(slug)').eq('id', data.user.id).maybeSingle();
  const slug = (p?.agencies as unknown as { slug: string } | null)?.slug;
  const allowed =
    !!p && p.status !== 'suspended' &&
    ((area === 'worker' && p.role === 'worker' && slug === agency) ||
      (area === 'admin' && (p.role === 'admin' || p.role === 'owner')) ||
      (area === 'supervisor' && p.role === 'supervisor'));
  if (!allowed) {
    await sb.auth.signOut();
    // The password was correct, so it is safe to say which door to use.
    if (p?.status === 'suspended') return { error: 'This account is paused. Contact your agency.' };
    const where: Record<string, string> = { worker: 'Worker login', admin: 'Agency admin login', owner: 'Agency admin login', supervisor: 'Site supervisor login' };
    if (p && area === 'worker' && p.role === 'worker') return { error: 'This account belongs to a different agency. Tap Change and pick your agency.' };
    if (p) return { error: `This is a ${p.role} account. Go back and use ${where[p.role]}.` };
    return { error: 'This account is not set up in Rota yet. Contact your agency.' };
  }
  if (p!.status === 'invited') await db.from('profiles').update({ status: 'active' }).eq('id', data.user.id);
  if (p!.must_change_password) redirect('/set-password');
  redirect(safeNext(next) || HOME[p!.role as keyof typeof HOME]);
}

export async function signOut() {
  await supabaseServer().auth.signOut();
  redirect('/');
}

export async function requestReset(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = emailSchema.safeParse(Object.fromEntries(fd));
  const ok = { ok: 'If that email has an account, we have sent a link to reset your password.' };
  if (!parsed.success) return { error: 'Enter a valid email.' };
  if (await limited('reset', 5, 60 * 60, parsed.data.email)) return ok;
  await sendPasswordLink(parsed.data.email, 'reset').catch(() => {});
  return ok;
}

/** Sends a secure set-password link. Used for invites and resets. Never reveals whether the account exists. */
export async function sendPasswordLink(email: string, kind: 'invite' | 'reset') {
  if (process.env.RESEND_API_KEY) {
    const { data, error } = await supabaseAdmin().auth.admin.generateLink({ type: 'recovery', email });
    if (error || !data.properties?.hashed_token) return;
    const link = `${APP_URL}/auth/confirm?token_hash=${data.properties.hashed_token}&type=recovery&next=/set-password`;
    const subject = kind === 'invite' ? 'You have been invited to Rota' : 'Reset your Rota password';
    const intro = kind === 'invite'
      ? 'Your agency has invited you to Rota, where you can book shifts, check in and see your payslips.'
      : 'We received a request to reset your password.';
    await sendEmail(email, subject, `${intro}\n\nSet your password here (link expires in 1 hour):\n${link}\n\nIf you did not expect this email you can ignore it.`);
  } else {
    await supabaseServer().auth.resetPasswordForEmail(email, { redirectTo: `${APP_URL}/auth/callback?next=/set-password` });
  }
}

export async function setNewPassword(_: FormState, fd: FormData): Promise<FormState> {
  const parsed = passwordSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { error: 'Your link has expired. Ask for a new one.' };
  const { error } = await sb.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: error.message.includes('different') ? 'Choose a password you have not used before.' : 'Could not save the password. Try again.' };
  const db = supabaseAdmin();
  const { data: p } = await db.from('profiles').select('role, status').eq('id', user.id).maybeSingle();
  await db.from('profiles').update({ must_change_password: false, ...(p?.status === 'invited' ? { status: 'active' } : {}) }).eq('id', user.id);
  redirect(`${HOME[(p?.role ?? 'worker') as keyof typeof HOME]}?msg=${encodeURIComponent('Password saved')}`);
}
