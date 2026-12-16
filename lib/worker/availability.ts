import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { AvailabilityPeriod } from "@/lib/supabase/database.types";

export type AvailabilitySlot = {
  weekday: number;
  period: AvailabilityPeriod;
};

export async function getAvailability(
  agencyId: string,
  workerId: string,
): Promise<AvailabilitySlot[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("availability")
    .select("weekday, period")
    .eq("agency_id", agencyId)
    .eq("worker_id", workerId);

  return (data ?? []) as AvailabilitySlot[];
}
