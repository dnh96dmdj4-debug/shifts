import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { TimesheetStatus } from "@/lib/supabase/database.types";

export type WorkerTimesheet = {
  bookingId: string;
  shiftTitle: string | null;
  startAt: string | null;
  hours: number;
  status: TimesheetStatus;
};

export async function getMyTimesheets(
  agencyId: string,
  workerId: string,
): Promise<WorkerTimesheet[]> {
  const admin = createAdminClient();
  const { data: bookings } = await admin
    .from("shift_bookings")
    .select("id, shift_id")
    .eq("agency_id", agencyId)
    .eq("worker_id", workerId);

  if (!bookings || bookings.length === 0) return [];

  const bookingByShift = new Map(
    bookings.map((booking) => [booking.shift_id, booking.id]),
  );
  const [timesheetResult, shiftResult] = await Promise.all([
    admin
      .from("timesheets")
      .select("booking_id, hours, status")
      .eq("agency_id", agencyId)
      .in(
        "booking_id",
        bookings.map((booking) => booking.id),
      ),
    admin
      .from("shifts")
      .select("id, title, start_at")
      .eq("agency_id", agencyId)
      .in(
        "id",
        bookings.map((booking) => booking.shift_id),
      ),
  ]);

  const shiftMap = new Map((shiftResult.data ?? []).map((shift) => [shift.id, shift]));

  return (timesheetResult.data ?? []).flatMap((timesheet) => {
    const shift = [...shiftMap.values()].find(
      (item) => bookingByShift.get(item.id) === timesheet.booking_id,
    );
    if (!shift) return [];
    return [
      {
        bookingId: timesheet.booking_id,
        shiftTitle: shift.title,
        startAt: shift.start_at,
        hours: timesheet.hours,
        status: timesheet.status,
      },
    ];
  });
}
