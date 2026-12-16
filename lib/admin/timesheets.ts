import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { TimesheetStatus } from "@/lib/supabase/database.types";

export type TimesheetItem = {
  bookingId: string;
  workerName: string | null;
  clientName: string | null;
  shiftTitle: string | null;
  startAt: string | null;
  hours: number;
  status: TimesheetStatus;
  adjusted: boolean;
  checkedInAt: string | null;
  checkedOutAt: string | null;
  approvedAt: string | null;
  exportedAt: string | null;
};

export async function getTimesheets(agencyId: string): Promise<TimesheetItem[]> {
  const admin = createAdminClient();
  const [
    timesheetResult,
    bookingResult,
    shiftResult,
    clientResult,
    profileResult,
    attendanceResult,
  ] = await Promise.all([
    admin
      .from("timesheets")
      .select("booking_id, hours, status, approved_at, exported_at, export_batch_id")
      .eq("agency_id", agencyId)
      .order("created_at", { ascending: false }),
    admin
      .from("shift_bookings")
      .select("id, worker_id, shift_id")
      .eq("agency_id", agencyId),
    admin
      .from("shifts")
      .select("id, title, client_id, start_at")
      .eq("agency_id", agencyId),
    admin.from("clients").select("id, name").eq("agency_id", agencyId),
    admin
      .from("profiles")
      .select("id, full_name")
      .eq("agency_id", agencyId)
      .eq("role", "worker"),
    admin
      .from("attendance")
      .select("booking_id, checked_in_at, checked_out_at, adjusted")
      .eq("agency_id", agencyId),
  ]);

  const bookingMap = new Map(
    (bookingResult.data ?? []).map((booking) => [booking.id, booking]),
  );
  const shiftMap = new Map((shiftResult.data ?? []).map((shift) => [shift.id, shift]));
  const clientNames = new Map(
    (clientResult.data ?? []).map((client) => [client.id, client.name]),
  );
  const workerNames = new Map(
    (profileResult.data ?? []).map((worker) => [worker.id, worker.full_name]),
  );
  const attendanceMap = new Map(
    (attendanceResult.data ?? []).map((row) => [row.booking_id, row]),
  );

  return (timesheetResult.data ?? []).map((timesheet) => {
    const booking = bookingMap.get(timesheet.booking_id);
    const shift = booking ? shiftMap.get(booking.shift_id) : null;
    const attendance = attendanceMap.get(timesheet.booking_id);

    return {
      bookingId: timesheet.booking_id,
      workerName: booking ? (workerNames.get(booking.worker_id) ?? null) : null,
      clientName: shift ? (clientNames.get(shift.client_id) ?? null) : null,
      shiftTitle: shift?.title ?? null,
      startAt: shift?.start_at ?? null,
      hours: timesheet.hours,
      status: timesheet.status,
      adjusted: attendance?.adjusted ?? false,
      checkedInAt: attendance?.checked_in_at ?? null,
      checkedOutAt: attendance?.checked_out_at ?? null,
      approvedAt: timesheet.approved_at,
      exportedAt: timesheet.exported_at,
    };
  });
}
