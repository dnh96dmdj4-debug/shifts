import 'server-only';
import { headers } from 'next/headers';
import { supabaseAdmin } from '@/lib/supabase/admin';

/** Returns true when the caller is over the limit. Backed by Postgres so it works across serverless instances. */
export async function limited(bucket: string, max: number, windowSeconds: number, extra = ''): Promise<boolean> {
  const ip = headers().get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const { data, error } = await supabaseAdmin().rpc('hit_rate_limit', {
    p_key: `${bucket}:${ip}:${extra}`, p_max: max, p_window_seconds: windowSeconds,
  });
  if (error) return false;
  return data === true;
}
