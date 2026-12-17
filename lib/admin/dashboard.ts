import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type DashboardStats = {
  activeWorkers: number;
  publishedShifts: number;
  pendingBookings: number;
  pendingTimesheets: number;
};

export async function getDashboardStats(agencyId: string): Promise<DashboardStats> {
  const admin = createAdminClient();
  const [workers, shifts, bookings, timesheets] = await Promise.all([
    admin
      .from("profiles")
      .select("id", { count: "exact", head: true })
      .eq("agency_id", agencyId)
      .eq("role", "worker")
      .eq("status", "active"),
    admin
      .from("shifts")
      .select("id", { count: "exact", head: true })
      .eq("agency_id", agencyId)
      .eq("status", "published"),
    admin
      .from("shift_bookings")
      .select("id", { count: "exact", head: true })
      .eq("agency_id", agencyId)
      .eq("status", "pending"),
    admin
      .from("timesheets")
      .select("booking_id", { count: "exact", head: true })
      .eq("agency_id", agencyId)
      .eq("status", "pending"),
  ]);

  return {
    activeWorkers: workers.count ?? 0,
    publishedShifts: shifts.count ?? 0,
    pendingBookings: bookings.count ?? 0,
    pendingTimesheets: timesheets.count ?? 0,
  };
}
