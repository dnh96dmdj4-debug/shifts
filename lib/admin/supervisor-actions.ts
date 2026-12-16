"use server";

import { revalidatePath } from "next/cache";
import { getAdminContext } from "@/lib/admin/context";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  clientIdSchema,
  createClientSchema,
  createSupervisorSchema,
  resetSupervisorPasswordSchema,
  supervisorIdSchema,
} from "@/lib/validation/supervisors";

export type AdminFormState = { error?: string; success?: string };

export async function createClientAction(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Admin access required" };

  const parsed = createClientSchema.safeParse({
    name: formData.get("name"),
    address: formData.get("address"),
    active: formData.get("active") !== "false",
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the client details" };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("clients").insert({
    agency_id: ctx.agencyId,
    name: parsed.data.name,
    address: parsed.data.address || null,
    active: parsed.data.active,
  });

  if (error) return { error: "Could not create client" };

  revalidatePath("/admin/clients");
  return { success: `Client ${parsed.data.name} created.` };
}

export async function setClientActiveAction(formData: FormData): Promise<void> {
  const ctx = await getAdminContext();
  if (!ctx) return;

  const parsed = clientIdSchema.safeParse({ clientId: formData.get("clientId") });
  const active = formData.get("active") === "true";
  if (!parsed.success) return;

  const admin = createAdminClient();
  await admin
    .from("clients")
    .update({ active })
    .eq("id", parsed.data.clientId)
    .eq("agency_id", ctx.agencyId);

  revalidatePath("/admin/clients");
}

export async function createSupervisorAction(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Admin access required" };

  const parsed = createSupervisorSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    clientId: formData.get("clientId"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the supervisor details" };
  }

  const admin = createAdminClient();
  const { data: client } = await admin
    .from("clients")
    .select("id")
    .eq("id", parsed.data.clientId)
    .eq("agency_id", ctx.agencyId)
    .maybeSingle();
  if (!client) return { error: "Client not found" };

  const { data: created, error } = await admin.auth.admin.createUser({
    email: parsed.data.email,
    password: parsed.data.password,
    email_confirm: true,
    user_metadata: { full_name: parsed.data.fullName },
  });
  if (error || !created.user) {
    return { error: "Could not create supervisor account" };
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id,
    agency_id: ctx.agencyId,
    role: "supervisor",
    full_name: parsed.data.fullName,
    client_id: client.id,
    status: "active",
    must_change_password: false,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return { error: "Could not create supervisor profile" };
  }

  revalidatePath("/admin/supervisors");
  return { success: `Supervisor ${parsed.data.fullName} created.` };
}

export async function resetSupervisorPasswordAction(
  _prev: AdminFormState,
  formData: FormData,
): Promise<AdminFormState> {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Admin access required" };

  const parsed = resetSupervisorPasswordSchema.safeParse({
    supervisorId: formData.get("supervisorId"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a valid password" };
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("id", parsed.data.supervisorId)
    .eq("agency_id", ctx.agencyId)
    .eq("role", "supervisor")
    .maybeSingle();
  if (!profile) return { error: "Supervisor not found" };

  const { error } = await admin.auth.admin.updateUserById(parsed.data.supervisorId, {
    password: parsed.data.password,
  });
  if (error) return { error: "Could not reset password" };

  return { success: "Supervisor password reset." };
}

export async function setSupervisorStatusAction(formData: FormData): Promise<void> {
  const ctx = await getAdminContext();
  if (!ctx) return;

  const parsed = supervisorIdSchema.safeParse({
    supervisorId: formData.get("supervisorId"),
  });
  const status = formData.get("status") === "active" ? "active" : "suspended";
  if (!parsed.success) return;

  const admin = createAdminClient();
  await admin
    .from("profiles")
    .update({ status })
    .eq("id", parsed.data.supervisorId)
    .eq("agency_id", ctx.agencyId)
    .eq("role", "supervisor");

  revalidatePath("/admin/supervisors");
}
