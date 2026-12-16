"use server";

import { revalidatePath } from "next/cache";
import { getAdminContext } from "@/lib/admin/context";
import { sendEmail } from "@/lib/email/resend";
import { createAdminClient } from "@/lib/supabase/admin";
import { uploadWorkerPhoto } from "@/lib/storage/worker-photos";
import {
  createWorkerSchema,
  importedWorkerSchema,
  updateWorkerSchema,
  workerIdSchema,
  workerStatusSchema,
  type CreateWorkerInput,
  type ImportedWorker,
} from "@/lib/validation/workers";
import { z } from "zod";

export type WorkerFormState = { error?: string; success?: string; imported?: number };

function temporaryPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return `Wka!${Buffer.from(bytes).toString("base64url")}Ab1`;
}

function emptyToUndefined(value: string | undefined): string | undefined {
  return value && value.trim() !== "" ? value : undefined;
}

async function inviteWorker(
  workerId: string,
  email: string,
  fullName: string,
): Promise<string | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink({
    type: "invite",
    email,
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/set-new-password`,
      data: { full_name: fullName },
    },
  });

  if (error || !data?.properties?.action_link) {
    return "Could not create an invite link";
  }

  try {
    await sendEmail({
      to: email,
      subject: "Your Rota shift account",
      html: `<p>Hello ${fullName},</p><p>Your Rota account is ready.</p><p><a href="${data.properties.action_link}">Set your password</a></p><p>This link expires soon.</p>`,
      text: `Set your Rota password: ${data.properties.action_link}`,
    });
  } catch {
    return "Invite email could not be sent";
  }

  await admin.from("profiles").update({ status: "invited" }).eq("id", workerId);

  return null;
}

async function provisionWorker(
  agencyId: string,
  input: CreateWorkerInput,
): Promise<string | null> {
  const admin = createAdminClient();
  const password = temporaryPassword();
  const { data: created, error } = await admin.auth.admin.createUser({
    email: input.email,
    password,
    email_confirm: false,
    user_metadata: { full_name: input.fullName },
  });

  if (error || !created.user) {
    return `Could not create ${input.email}`;
  }

  const workerId = created.user.id;
  const { error: profileError } = await admin.from("profiles").insert({
    id: workerId,
    agency_id: agencyId,
    role: "worker",
    full_name: input.fullName,
    phone: emptyToUndefined(input.phone),
    status: "invited",
    must_change_password: true,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(workerId);
    return `Could not create profile for ${input.email}`;
  }

  const { error: detailError } = await admin.from("worker_details").insert({
    profile_id: workerId,
    agency_id: agencyId,
    address: emptyToUndefined(input.address),
    date_of_birth: emptyToUndefined(input.dateOfBirth) ?? null,
    emergency_contact_name: emptyToUndefined(input.emergencyContactName),
    emergency_contact_phone: emptyToUndefined(input.emergencyContactPhone),
    notes: emptyToUndefined(input.notes),
  });

  if (detailError) {
    await admin.from("profiles").delete().eq("id", workerId);
    await admin.auth.admin.deleteUser(workerId);
    return `Could not create worker details for ${input.email}`;
  }

  return inviteWorker(workerId, input.email, input.fullName);
}

export async function createWorkerAction(
  _prev: WorkerFormState,
  formData: FormData,
): Promise<WorkerFormState> {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Admin access required" };

  const parsed = createWorkerSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    address: formData.get("address"),
    dateOfBirth: formData.get("dateOfBirth"),
    emergencyContactName: formData.get("emergencyContactName"),
    emergencyContactPhone: formData.get("emergencyContactPhone"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the worker details" };
  }

  const error = await provisionWorker(ctx.agencyId, parsed.data);
  if (error) return { error };

  revalidatePath("/admin/workers");
  return { success: `Worker ${parsed.data.fullName} invited.` };
}

export async function updateWorkerAction(
  _prev: WorkerFormState,
  formData: FormData,
): Promise<WorkerFormState> {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Admin access required" };

  const parsed = updateWorkerSchema.safeParse({
    workerId: formData.get("workerId"),
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    address: formData.get("address"),
    dateOfBirth: formData.get("dateOfBirth"),
    emergencyContactName: formData.get("emergencyContactName"),
    emergencyContactPhone: formData.get("emergencyContactPhone"),
    notes: formData.get("notes"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the worker details" };
  }

  const admin = createAdminClient();
  const { error: profileError } = await admin
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      phone: emptyToUndefined(parsed.data.phone) ?? null,
    })
    .eq("id", parsed.data.workerId)
    .eq("agency_id", ctx.agencyId);

  if (profileError) return { error: "Could not update worker" };

  const { error: detailError } = await admin.from("worker_details").upsert({
    profile_id: parsed.data.workerId,
    agency_id: ctx.agencyId,
    address: emptyToUndefined(parsed.data.address) ?? null,
    date_of_birth: emptyToUndefined(parsed.data.dateOfBirth) ?? null,
    emergency_contact_name: emptyToUndefined(parsed.data.emergencyContactName) ?? null,
    emergency_contact_phone: emptyToUndefined(parsed.data.emergencyContactPhone) ?? null,
    notes: emptyToUndefined(parsed.data.notes) ?? null,
  });

  if (detailError) return { error: "Could not update worker details" };

  revalidatePath(`/admin/workers/${parsed.data.workerId}`);
  revalidatePath("/admin/workers");
  return { success: "Worker updated." };
}

export async function setWorkerStatusAction(formData: FormData): Promise<void> {
  const ctx = await getAdminContext();
  if (!ctx) return;

  const parsed = workerStatusSchema.safeParse({
    workerId: formData.get("workerId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return;

  const admin = createAdminClient();
  await admin
    .from("profiles")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.workerId)
    .eq("agency_id", ctx.agencyId);

  revalidatePath("/admin/workers");
  revalidatePath(`/admin/workers/${parsed.data.workerId}`);
}

export async function resendInviteAction(formData: FormData): Promise<void> {
  const ctx = await getAdminContext();
  if (!ctx) return;

  const parsed = workerIdSchema.safeParse({ workerId: formData.get("workerId") });
  if (!parsed.success) return;

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("full_name, status")
    .eq("id", parsed.data.workerId)
    .eq("agency_id", ctx.agencyId)
    .maybeSingle();

  if (!profile) return;

  const { data: authUser } = await admin.auth.admin.getUserById(parsed.data.workerId);
  if (!authUser.user?.email) return;

  const password = temporaryPassword();
  await admin.auth.admin.updateUserById(parsed.data.workerId, { password });
  await inviteWorker(parsed.data.workerId, authUser.user.email, profile.full_name);
}

export async function uploadWorkerPhotoAction(
  _prev: WorkerFormState,
  formData: FormData,
): Promise<WorkerFormState> {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Admin access required" };

  const parsed = workerIdSchema.safeParse({ workerId: formData.get("workerId") });
  const file = formData.get("photo");
  if (!parsed.success || !(file instanceof File)) {
    return { error: "Choose a photo" };
  }

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("id", parsed.data.workerId)
    .eq("agency_id", ctx.agencyId)
    .maybeSingle();
  if (!profile) return { error: "Worker not found" };

  try {
    const path = await uploadWorkerPhoto(ctx.agencyId, parsed.data.workerId, file);
    await admin
      .from("profiles")
      .update({ photo_path: path })
      .eq("id", parsed.data.workerId);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Could not upload photo" };
  }

  revalidatePath(`/admin/workers/${parsed.data.workerId}`);
  return { success: "Photo uploaded." };
}

export async function importWorkersAction(
  _prev: WorkerFormState,
  formData: FormData,
): Promise<WorkerFormState> {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Admin access required" };

  const raw = String(formData.get("workers") ?? "[]");
  let rows: unknown;
  try {
    rows = JSON.parse(raw);
  } catch {
    return { error: "Invalid preview data" };
  }

  const schema = z.array(importedWorkerSchema).max(100);
  const parsed = schema.safeParse(rows);
  if (!parsed.success) {
    return { error: "Invalid preview data" };
  }

  const rowsToImport: ImportedWorker[] = parsed.data;
  const errors: string[] = [];
  let imported = 0;

  for (const row of rowsToImport) {
    const error = await provisionWorker(ctx.agencyId, {
      fullName: row.fullName,
      email: row.email,
      phone: row.phone,
    });
    if (error) errors.push(error);
    else imported += 1;
  }

  revalidatePath("/admin/workers");
  return {
    imported,
    success: errors.length === 0 ? `Imported ${imported} workers.` : undefined,
    error:
      errors.length > 0
        ? `${imported} imported. ${errors.slice(0, 3).join("; ")}`
        : undefined,
  };
}
