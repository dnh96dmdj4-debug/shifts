import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const AREAS: { prefix: string; roles: string[]; login: string }[] = [
  { prefix: '/owner', roles: ['owner'], login: '/admin/login' },
  { prefix: '/admin', roles: ['admin'], login: '/admin/login' },
  { prefix: '/scan', roles: ['supervisor'], login: '/supervisor/login' },
  { prefix: '/shifts', roles: ['worker'], login: '/agency' },
  { prefix: '/availability', roles: ['worker'], login: '/agency' },
  { prefix: '/checkin', roles: ['worker'], login: '/agency' },
  { prefix: '/payslips', roles: ['worker'], login: '/agency' },
  { prefix: '/profile', roles: ['worker'], login: '/agency' },
  { prefix: '/notifications', roles: ['worker'], login: '/agency' },
];
const HOME: Record<string, string> = { owner: '/owner', admin: '/admin', worker: '/shifts', supervisor: '/scan' };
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
  const { data: { user } } = await sb.auth.getUser();
  const path = req.nextUrl.pathname;
  if (PUBLIC.includes(path)) return res;
  const area = AREAS.find((a) => path === a.prefix || path.startsWith(a.prefix + '/'));
  if (!area) return res;

  if (!user) {
    const url = req.nextUrl.clone();
    url.pathname = area.login;
    url.search = `?next=${encodeURIComponent(path + req.nextUrl.search)}`;
    return NextResponse.redirect(url);
  }
  const { data: p } = await sb.from('profiles').select('role, status, must_change_password').eq('id', user.id).maybeSingle();
  const to = (pathname: string) => {
    const url = req.nextUrl.clone();
    url.pathname = pathname;
    url.search = '';
    return NextResponse.redirect(url);
  };
  if (!p || p.status === 'suspended') return to('/suspended');
  if (p.must_change_password) return to('/set-password');
  if (!area.roles.includes(p.role)) return to(HOME[p.role] ?? '/');
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|icons|manifest.webmanifest|sw.js|offline.html).*)'],
};
