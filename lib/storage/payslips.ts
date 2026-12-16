import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export const MAX_PAYSLIP_BYTES = 5 * 1024 * 1024;
export const PAYSLIP_MIME_TYPE = "application/pdf";

export function payslipPath(
  agencyId: string,
  workerId: string,
  periodStart: string,
  periodEnd: string,
): string {
  return `${agencyId}/${workerId}/${periodStart}_${periodEnd}.pdf`;
}

export async function uploadPayslip(
  agencyId: string,
  workerId: string,
  periodStart: string,
  periodEnd: string,
  file: File,
): Promise<string> {
  if (file.type !== PAYSLIP_MIME_TYPE) {
    throw new Error("Payslip must be a PDF");
  }
  if (file.size > MAX_PAYSLIP_BYTES) {
    throw new Error("Payslip must be 5 MB or smaller");
  }

  const path = payslipPath(agencyId, workerId, periodStart, periodEnd);
  const admin = createAdminClient();
  const { error } = await admin.storage
    .from("payslips")
    .upload(path, Buffer.from(await file.arrayBuffer()), {
      contentType: PAYSLIP_MIME_TYPE,
      upsert: true,
    });

  if (error) throw new Error("Could not upload payslip");
  return path;
}

export async function signedPayslipUrl(path: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from("payslips")
    .createSignedUrl(path, 60 * 60);

  return error ? null : data.signedUrl;
}

export async function deletePayslipFile(path: string): Promise<void> {
  const admin = createAdminClient();
  await admin.storage.from("payslips").remove([path]);
}
