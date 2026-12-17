"use server";

import { revalidatePath } from "next/cache";
import { getAdminContext } from "@/lib/admin/context";
import { notifyWorkers } from "@/lib/push/notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import { deletePayslipFile, uploadPayslip } from "@/lib/storage/payslips";
import { payslipIdSchema, payslipUploadSchema } from "@/lib/validation/payslips";

export type PayslipFormState = { error?: string; success?: string };

export async function uploadPayslipAction(
  _prev: PayslipFormState,
  formData: FormData,
): Promise<PayslipFormState> {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Admin access required" };

  const parsed = payslipUploadSchema.safeParse({
    workerId: formData.get("workerId"),
    periodStart: formData.get("periodStart"),
    periodEnd: formData.get("periodEnd"),
    gross: formData.get("gross"),
    net: formData.get("net"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the payslip details" };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) return { error: "Choose a PDF" };

  const admin = createAdminClient();
  const { data: worker } = await admin
    .from("profiles")
    .select("id")
    .eq("id", parsed.data.workerId)
    .eq("agency_id", ctx.agencyId)
    .eq("role", "worker")
    .maybeSingle();
  if (!worker) return { error: "Worker not found" };

  try {
    const path = await uploadPayslip(
      ctx.agencyId,
      parsed.data.workerId,
      parsed.data.periodStart,
      parsed.data.periodEnd,
      file,
    );

    const { error } = await admin.from("payslips").upsert(
      {
        agency_id: ctx.agencyId,
        worker_id: parsed.data.workerId,
        period_start: parsed.data.periodStart,
        period_end: parsed.data.periodEnd,
        gross: parsed.data.gross,
        net: parsed.data.net,
        file_path: path,
        uploaded_by: ctx.userId,
      },
      { onConflict: "agency_id,worker_id,period_start,period_end" },
    );

    if (error) {
      await deletePayslipFile(path);
      return { error: "Could not save payslip details" };
    }
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not upload payslip",
    };
  }

  await notifyWorkers(ctx.agencyId, [parsed.data.workerId], {
    type: "payslip",
    title: "New payslip",
    body: `Your payslip for ${parsed.data.periodStart} to ${parsed.data.periodEnd} is ready.`,
    href: "/payslips",
  });

  revalidatePath("/admin/payslips");
  return { success: "Payslip uploaded." };
}

export async function deletePayslipAction(formData: FormData): Promise<void> {
  const ctx = await getAdminContext();
  if (!ctx) return;

  const parsed = payslipIdSchema.safeParse({ payslipId: formData.get("payslipId") });
  if (!parsed.success) return;

  const admin = createAdminClient();
  const { data: payslip } = await admin
    .from("payslips")
    .select("file_path")
    .eq("id", parsed.data.payslipId)
    .eq("agency_id", ctx.agencyId)
    .maybeSingle();
  if (!payslip) return;

  await admin
    .from("payslips")
    .delete()
    .eq("id", parsed.data.payslipId)
    .eq("agency_id", ctx.agencyId);
  await deletePayslipFile(payslip.file_path);

  revalidatePath("/admin/payslips");
}
