"use server";

import { revalidatePath } from "next/cache";
import { verifyQrToken } from "@/lib/qr";
import { getSupervisorContext } from "@/lib/supervisor/context";
import { createAdminClient } from "@/lib/supabase/admin";
import { scanSchema } from "@/lib/validation/scan";

export type ScanState = { error?: string; success?: string };

const WINDOW_MS = 30 * 60 * 1000;

function hoursBetween(start: string, end: string, breakMinutes: number): number {
  const total = (new Date(end).getTime() - new Date(start).getTime()) / 3_600_000;
  return Math.max(0, total - breakMinutes / 60);
}

function roundHours(hours: number, roundingMinutes: number): number {
  if (roundingMinutes <= 0) return Math.round(hours * 100) / 100;
  const step = roundingMinutes / 60;
  return Math.round(hours / step) * step;
}

export async function scanAction(
  _prev: ScanState,
  formData: FormData,
): Promise<ScanState> {
  const ctx = await getSupervisorContext();
  if (!ctx) return { error: "Supervisor access required" };

  const parsed = scanSchema.safeParse({
    token: formData.get("token"),
    mode: formData.get("mode"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid code" };
  }

  let payload;
  try {
    payload = verifyQrToken(parsed.data.token);
  } catch {
    return { error: "Check-in codes are not configured" };
  }
  if (!payload || payload.a !== ctx.agencyId) {
    return { error: "This code is invalid or has expired" };
  }

  const admin = createAdminClient();
  const { data: worker } = await admin
    .from("profiles")
    .select("id, full_name")
    .eq("id", payload.w)
    .eq("agency_id", ctx.agencyId)
    .eq("role", "worker")
    .eq("status", "active")
    .maybeSingle();

  if (!worker) return { error: "Worker not found" };

  const now = Date.now();
  const { data: bookings } = await admin
    .from("shift_bookings")
    .select("id, shift_id")
    .eq("worker_id", worker.id)
    .eq("agency_id", ctx.agencyId)
    .in("status", ["pending", "confirmed"]);

  if (!bookings || bookings.length === 0) {
    return { error: "This worker has no active booking" };
  }

  const bookingByShift = new Map(bookings.map((booking) => [booking.shift_id, booking]));
  const { data: shifts } = await admin
    .from("shifts")
    .select("id, client_id, title, start_at, end_at, unpaid_break_minutes")
    .eq("agency_id", ctx.agencyId)
    .in(
      "id",
      bookings.map((booking) => booking.shift_id),
    )
    .order("start_at", { ascending: true });

  const eligible = shifts?.find((shift) => {
    if (shift.client_id !== ctx.clientId || !bookingByShift.has(shift.id)) return false;
    const start = new Date(shift.start_at).getTime() - WINDOW_MS;
    const end = new Date(shift.end_at).getTime() + WINDOW_MS;
    return shift.id && now >= start && now <= end;
  });

  if (!eligible) {
    return { error: "No current shift found at your client" };
  }

  const booking = bookingByShift.get(eligible.id);
  if (!booking) return { error: "No current booking found" };

  const { data: attendance } = await admin
    .from("attendance")
    .select("booking_id, checked_in_at, checked_out_at")
    .eq("booking_id", booking.id)
    .eq("agency_id", ctx.agencyId)
    .maybeSingle();

  const timestamp = new Date(now).toISOString();

  if (parsed.data.mode === "in") {
    if (attendance?.checked_in_at) {
      return { error: `${worker.full_name} is already checked in` };
    }

    const { error } = attendance
      ? await admin
          .from("attendance")
          .update({ checked_in_at: timestamp, checked_in_by: ctx.userId })
          .eq("booking_id", booking.id)
          .eq("agency_id", ctx.agencyId)
      : await admin.from("attendance").insert({
          booking_id: booking.id,
          agency_id: ctx.agencyId,
          checked_in_at: timestamp,
          checked_in_by: ctx.userId,
        });

    if (error) return { error: "Could not record check-in" };

    revalidatePath("/scan");
    return { success: `${worker.full_name} checked in for ${eligible.title}.` };
  }

  if (!attendance?.checked_in_at) {
    return { error: `${worker.full_name} is not checked in` };
  }
  if (attendance.checked_out_at) {
    return { error: `${worker.full_name} is already checked out` };
  }

  const { error: attendanceError } = await admin
    .from("attendance")
    .update({ checked_out_at: timestamp, checked_out_by: ctx.userId })
    .eq("booking_id", booking.id)
    .eq("agency_id", ctx.agencyId);

  if (attendanceError) return { error: "Could not record check-out" };

  const { data: agency } = await admin
    .from("agencies")
    .select("rounding_minutes")
    .eq("id", ctx.agencyId)
    .maybeSingle();

  const hours = roundHours(
    hoursBetween(attendance.checked_in_at, timestamp, eligible.unpaid_break_minutes),
    agency?.rounding_minutes ?? 0,
  );

  const { error: timesheetError } = await admin.from("timesheets").upsert(
    {
      booking_id: booking.id,
      agency_id: ctx.agencyId,
      hours,
      status: "pending",
    },
    { onConflict: "booking_id" },
  );

  if (timesheetError) return { error: "Attendance saved, but timesheet failed" };

  revalidatePath("/scan");
  return {
    success: `${worker.full_name} checked out. ${hours.toFixed(2)} hours recorded.`,
  };
}
