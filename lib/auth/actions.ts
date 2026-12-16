"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { homeForRole, loginForRole, type Role } from "./routes";
import { loginRateLimiter } from "@/lib/security/rate-limit";
import {
  loginSchema,
  newPasswordSchema,
  resetRequestSchema,
} from "@/lib/validation/auth";

export type AuthFormState = {
  error?: string;
  success?: string;
};

const GENERIC_LOGIN_ERROR = "Check your agency, email and password.";

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

async function clientIp(): Promise<string> {
  const h = await headers();
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export async function selectAgencyAction(formData: FormData): Promise<void> {
  const slug = String(formData.get("agencySlug") ?? "");
  const role = String(formData.get("role") ?? "worker");

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return;
  }

  const admin = createAdminClient();
  const { data } = await admin
    .from("agencies")
    .select("id")
    .eq("slug", slug)
    .eq("active", true)
    .maybeSingle();

  if (!data) return;

  const store = await cookies();
  store.set("rota_agency", slug, {
    ...COOKIE_OPTIONS,
    httpOnly: false,
    maxAge: 60 * 60 * 24 * 30,
  });
  store.set("rota_login_role", role, {
    ...COOKIE_OPTIONS,
    httpOnly: false,
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function signInAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    agencySlug: formData.get("agencySlug"),
  });

  if (!parsed.success) {
    return { error: GENERIC_LOGIN_ERROR };
  }

  const ip = await clientIp();
  const limited = loginRateLimiter.check(`${parsed.data.email}:${ip}`);
  if (!limited.allowed) {
    return { error: "Too many attempts. Try again shortly." };
  }

  const admin = createAdminClient();
  const { data: agency } = await admin
    .from("agencies")
    .select("id")
    .eq("slug", parsed.data.agencySlug)
    .eq("active", true)
    .maybeSingle();

  if (!agency) {
    return { error: GENERIC_LOGIN_ERROR };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return { error: GENERIC_LOGIN_ERROR };
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("id, agency_id, role, status, must_change_password")
    .eq("id", data.user.id)
    .maybeSingle();

  if (
    !profile ||
    profile.agency_id !== agency.id ||
    profile.status !== "active" ||
    !["owner", "admin", "worker", "supervisor"].includes(profile.role)
  ) {
    await supabase.auth.signOut();
    return { error: GENERIC_LOGIN_ERROR };
  }

  loginRateLimiter.reset(`${parsed.data.email}:${ip}`);

  const store = await cookies();
  store.set("rota_role", profile.role, COOKIE_OPTIONS);
  store.set(
    "rota_must_change_password",
    String(profile.must_change_password),
    COOKIE_OPTIONS,
  );

  if (profile.must_change_password) {
    redirect("/set-new-password");
  }

  redirect(homeForRole(profile.role as Role));
}

export async function changePasswordAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = newPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Enter a valid password",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return { error: "Could not change password. Please try again." };
  }

  const admin = createAdminClient();
  await admin
    .from("profiles")
    .update({ must_change_password: false, status: "active" })
    .eq("id", data.user.id);

  const store = await cookies();
  store.set("rota_must_change_password", "false", COOKIE_OPTIONS);

  const { data: profile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();

  redirect(homeForRole((profile?.role as Role) ?? "worker"));
}

export async function requestPasswordResetAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const parsed = resetRequestSchema.safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { error: "Enter a valid email address" };
  }

  const ip = await clientIp();
  const limited = loginRateLimiter.check(`reset:${parsed.data.email}:${ip}`);
  if (!limited.allowed) {
    return { error: "Too many attempts. Try again shortly." };
  }

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/reset-password`,
  });

  return { success: "If the account exists, a reset link has been sent." };
}

export async function signOutAction(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();

  const store = await cookies();
  for (const name of ["rota_role", "rota_must_change_password"]) {
    store.delete(name);
  }

  redirect("/");
}

export async function roleHomeAction(): Promise<void> {
  const store = await cookies();
  const role = store.get("rota_role")?.value as Role | undefined;
  redirect(role ? homeForRole(role) : loginForRole("worker"));
}
