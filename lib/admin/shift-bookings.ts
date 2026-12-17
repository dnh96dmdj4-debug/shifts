import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { BookingStatus } from "@/lib/supabase/database.types";

export type ShiftBookingItem = {
  id: string;
  workerId: string;
  workerName: string | null;
  workerEmail: string | null;
  status: BookingStatus;
  createdAt: string;
};

export async function getShiftBookings(
  agencyId: string,
  shiftId: string,
): Promise<ShiftBookingItem[]> {
  const admin = createAdminClient();
  const { data: bookings } = await admin
    .from("shift_bookings")
    .select("id, worker_id, status, created_at")
    .eq("agency_id", agencyId)
    .eq("shift_id", shiftId)
    .order("created_at", { ascending: true });

  if (!bookings || bookings.length === 0) return [];

  const { data: profiles } = await admin
    .from("profiles")
    .select("id, full_name")
    .eq("agency_id", agencyId)
    .in(
      "id",
      bookings.map((booking) => booking.worker_id),
    );

  const names = new Map(
    (profiles ?? []).map((profile) => [profile.id, profile.full_name]),
  );

  const items: ShiftBookingItem[] = [];
  for (const booking of bookings) {
    const { data: authUser } = await admin.auth.admin.getUserById(booking.worker_id);
    items.push({
      id: booking.id,
      workerId: booking.worker_id,
      workerName: names.get(booking.worker_id) ?? null,
      workerEmail: authUser.user?.email ?? null,
      status: booking.status,
      createdAt: booking.created_at,
    });
  }

  return items;
}
