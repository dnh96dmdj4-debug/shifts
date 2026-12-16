import "server-only";

import { signedPayslipUrl, payslipPath } from "@/lib/storage/payslips";
import { createAdminClient } from "@/lib/supabase/admin";

export type WorkerPayslip = {
  id: string;
  periodStart: string;
  periodEnd: string;
  gross: number;
  net: number;
  createdAt: string;
  url: string | null;
};

export async function getMyPayslips(
  agencyId: string,
  workerId: string,
): Promise<WorkerPayslip[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("payslips")
    .select("id, period_start, period_end, gross, net, file_path, created_at")
    .eq("agency_id", agencyId)
    .eq("worker_id", workerId)
    .order("period_end", { ascending: false });

  const payslips: WorkerPayslip[] = [];
  for (const payslip of data ?? []) {
    const expectedPath = payslipPath(
      agencyId,
      workerId,
      payslip.period_start,
      payslip.period_end,
    );
    if (payslip.file_path !== expectedPath) continue;

    payslips.push({
      id: payslip.id,
      periodStart: payslip.period_start,
      periodEnd: payslip.period_end,
      gross: payslip.gross,
      net: payslip.net,
      createdAt: payslip.created_at,
      url: await signedPayslipUrl(payslip.file_path),
    });
  }

  return payslips;
}
