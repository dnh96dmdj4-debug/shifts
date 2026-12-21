import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

/**
 * Keeps the Supabase session fresh and sends signed-out visitors to the right login.
 * Role checks happen in each layout and page (requireRole), so this stays to one quick auth check.
 */
const AREAS: { prefix: string; login: string }[] = [
  { prefix: '/owner', login: '/admin/login' },
  { prefix: '/admin', login: '/admin/login' },
  { prefix: '/scan', login: '/supervisor/login' },
  { prefix: '/shifts', login: '/agency' },
  { prefix: '/availability', login: '/agency' },
  { prefix: '/checkin', login: '/agency' },
  { prefix: '/payslips', login: '/agency' },
  { prefix: '/profile', login: '/agency' },
  { prefix: '/notifications', login: '/agency' },
];
const PUBLIC = ['/admin/login'];

export async function middleware(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const path = req.nextUrl.pathname;
  const area = PUBLIC.includes(path) ? null : AREAS.find((a) => path === a.prefix || path.startsWith(a.prefix + '/'));

  // Refreshes the session cookie if needed. Verified locally when the project uses asymmetric keys.
  const { data } = await sb.auth.getClaims();
  if (area && !data?.claims?.sub) {
    const url = req.nextUrl.clone();
    url.pathname = area.login;
    url.search = `?next=${encodeURIComponent(path + req.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icon.png|icons|manifest.webmanifest|sw.js|offline.html|api/qr).*)'],
};
