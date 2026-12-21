import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import type { Profile, Role } from '@/lib/types';

export const HOME: Record<Role, string> = { owner: '/owner', admin: '/admin', worker: '/shifts', supervisor: '/scan' };
export const LOGIN: Record<Role, string> = { owner: '/admin/login', admin: '/admin/login', worker: '/agency', supervisor: '/supervisor/login' };

/**
 * The signed-in user's id. getClaims() verifies the session token locally when the project uses
 * asymmetric signing keys (no network call), and falls back to asking Supabase Auth otherwise.
 */
export const getUserId = cache(async (): Promise<string | null> => {
  const sb = supabaseServer();
  const { data, error } = await sb.auth.getClaims();
  if (!error && data?.claims?.sub) return data.claims.sub as string;
  const { data: u } = await sb.auth.getUser();
  return u.user?.id ?? null;
});

/** Cached for the whole request, so layout and page share one lookup. */
export const getProfile = cache(async (): Promise<Profile | null> => {
  const id = await getUserId();
  if (!id) return null;
  const { data } = await supabaseServer().from('profiles').select('*').eq('id', id).maybeSingle();
  return (data as Profile) ?? null;
});

/** Use at the top of every protected page and server action. */
export async function requireRole(...roles: Role[]): Promise<Profile> {
  const p = await getProfile();
  if (!p) redirect(LOGIN[roles[0]]);
  if (p.status === 'suspended' || p.deleted_at) redirect('/suspended');
  if (p.must_change_password) redirect('/set-password');
  if (!roles.includes(p.role)) redirect(HOME[p.role]);
  return p;
}
