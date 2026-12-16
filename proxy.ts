import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  homeForRole,
  loginForRole,
  requiredRoleForPath,
  type Role,
} from "@/lib/auth/routes";

const PUBLIC_AUTH_PATHS = [
  "/worker/login",
  "/admin/login",
  "/scan/login",
  "/agency",
  "/forgot-password",
  "/reset-password",
];

function copyCookies(from: NextResponse, to: NextResponse): NextResponse {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie);
  });
  return to;
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = user
    ? await supabase
        .from("profiles")
        .select("role, status, must_change_password")
        .eq("id", user.id)
        .maybeSingle()
    : { data: null };

  const role = (profile?.role as Role | undefined) ?? null;
  const active = profile?.status === "active";
  const mustChange = profile?.must_change_password === true;

  const redirectTo = (path: string) =>
    copyCookies(response, NextResponse.redirect(new URL(path, request.url)));

  if (user && role && active && PUBLIC_AUTH_PATHS.includes(pathname)) {
    if (mustChange && pathname !== "/set-new-password") {
      return redirectTo("/set-new-password");
    }
    if (!mustChange) {
      return redirectTo(homeForRole(role));
    }
  }

  const mayFinishInvite =
    !!user && !!role && mustChange && pathname === "/set-new-password";

  if ((!user || !role || !active) && !mayFinishInvite) {
    const required = requiredRoleForPath(pathname);
    if (required || pathname === "/set-new-password") {
      const login = loginForRole(required ?? "worker");
      const next = `${pathname}${search}`;
      return redirectTo(`${login}?next=${encodeURIComponent(next)}`);
    }
    return response;
  }

  if (mustChange && pathname !== "/set-new-password") {
    return redirectTo("/set-new-password");
  }

  if (pathname === "/set-new-password" && !mustChange) {
    return redirectTo(homeForRole(role));
  }

  const required = requiredRoleForPath(pathname);
  if (required && role !== required) {
    return redirectTo(loginForRole(required));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|icons/).*)",
  ],
};
