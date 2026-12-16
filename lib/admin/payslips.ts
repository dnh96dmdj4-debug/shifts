import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { signedPayslipUrl } from "@/lib/storage/payslips";

export type PayslipItem = {
  id: string;
  workerId: string;
  workerName: string | null;
  periodStart: string;
  periodEnd: string;
  gross: number;
  net: number;
  createdAt: string;
  url: string | null;
};

export type PayslipWorker = { id: string; fullName: string };

export async function getPayslipWorkers(agencyId: string): Promise<PayslipWorker[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("id, full_name")
    .eq("agency_id", agencyId)
    .eq("role", "worker")
    .eq("status", "active")
    .order("full_name", { ascending: true });

  return (data ?? []).map((worker) => ({
    id: worker.id,
    fullName: worker.full_name,
  }));
}

export async function getPayslips(agencyId: string): Promise<PayslipItem[]> {
  const admin = createAdminClient();
  const [payslipResult, profileResult] = await Promise.all([
    admin
      .from("payslips")
      .select(
        "id, worker_id, period_start, period_end, gross, net, file_path, created_at",
      )
      .eq("agency_id", agencyId)
      .order("period_end", { ascending: false }),
    admin
      .from("profiles")
      .select("id, full_name")
      .eq("agency_id", agencyId)
      .eq("role", "worker"),
  ]);

  const names = new Map(
    (profileResult.data ?? []).map((worker) => [worker.id, worker.full_name]),
  );

  const items: PayslipItem[] = [];
  for (const payslip of payslipResult.data ?? []) {
    items.push({
      id: payslip.id,
      workerId: payslip.worker_id,
      workerName: names.get(payslip.worker_id) ?? null,
      periodStart: payslip.period_start,
      periodEnd: payslip.period_end,
      gross: payslip.gross,
      net: payslip.net,
      createdAt: payslip.created_at,
      url: await signedPayslipUrl(payslip.file_path),
    });
  }

  return items;
}
