import 'server-only';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import type { Profile, Role } from '@/lib/types';

export const HOME: Record<Role, string> = { owner: '/owner', admin: '/admin', worker: '/shifts', supervisor: '/scan' };
export const LOGIN: Record<Role, string> = { owner: '/admin/login', admin: '/admin/login', worker: '/agency', supervisor: '/supervisor/login' };

export async function getProfile(): Promise<Profile | null> {
  const sb = supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data } = await sb.from('profiles').select('*').eq('id', user.id).maybeSingle();
  return (data as Profile) ?? null;
}

/** Use at the top of every protected page and server action. */
export async function requireRole(...roles: Role[]): Promise<Profile> {
  const p = await getProfile();
  if (!p) redirect(LOGIN[roles[0]]);
  if (p.status === 'suspended') redirect('/suspended');
  if (p.must_change_password) redirect('/set-password');
  if (!roles.includes(p.role)) redirect(HOME[p.role]);
  return p;
}
