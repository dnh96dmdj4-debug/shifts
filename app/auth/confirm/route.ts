import { NextResponse, type NextRequest } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { supabaseServer } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
  const token_hash = req.nextUrl.searchParams.get('token_hash');
  const type = req.nextUrl.searchParams.get('type') as EmailOtpType | null;
  const next = req.nextUrl.searchParams.get('next') ?? '/set-password';
  const safe = next.startsWith('/') && !next.startsWith('//') ? next : '/set-password';
  if (token_hash && type) {
    const { error } = await supabaseServer().auth.verifyOtp({ type, token_hash });
    if (!error) return NextResponse.redirect(new URL(safe, req.url));
  }
  return NextResponse.redirect(new URL('/forgot?msg=' + encodeURIComponent('That link has expired. Ask for a new one.'), req.url));
}
