"use server";

import { revalidatePath } from "next/cache";
import { getAdminContext } from "@/lib/admin/context";
import { notifyWorkers } from "@/lib/push/notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import { timesheetHoursSchema, timesheetStatusSchema } from "@/lib/validation/timesheets";

export type TimesheetFormState = { error?: string; success?: string };

export async function updateTimesheetAction(
  _prev: TimesheetFormState,
  formData: FormData,
): Promise<TimesheetFormState> {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Admin access required" };

  const parsed = timesheetHoursSchema.safeParse({
    bookingId: formData.get("bookingId"),
    hours: formData.get("hours"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter valid hours" };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("timesheets")
    .update({
      hours: parsed.data.hours,
      status: "pending",
      approved_by: null,
      approved_at: null,
    })
    .eq("booking_id", parsed.data.bookingId)
    .eq("agency_id", ctx.agencyId);

  if (error) return { error: "Could not update hours" };

  await admin
    .from("attendance")
    .update({ adjusted: true })
    .eq("booking_id", parsed.data.bookingId)
    .eq("agency_id", ctx.agencyId);

  revalidatePath("/admin/timesheets");
  return { success: "Hours updated. Timesheet returned to pending." };
}

export async function approveTimesheetAction(formData: FormData): Promise<void> {
  const ctx = await getAdminContext();
  if (!ctx) return;

  const parsed = timesheetStatusSchema.safeParse({
    bookingId: formData.get("bookingId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return;

  const admin = createAdminClient();
  const { error } = await admin
    .from("timesheets")
    .update({
      status: parsed.data.status,
      approved_by: parsed.data.status === "approved" ? ctx.userId : null,
      approved_at: parsed.data.status === "approved" ? new Date().toISOString() : null,
    })
    .eq("booking_id", parsed.data.bookingId)
    .eq("agency_id", ctx.agencyId);

  if (error) return;

  if (parsed.data.status === "approved") {
    const { data: booking } = await admin
      .from("shift_bookings")
      .select("worker_id")
      .eq("id", parsed.data.bookingId)
      .eq("agency_id", ctx.agencyId)
      .maybeSingle();

    if (booking) {
      await notifyWorkers(ctx.agencyId, [booking.worker_id], {
        type: "timesheet_approved",
        title: "Timesheet approved",
        body: "Your timesheet has been approved.",
        href: "/check-in",
      });
    }
  }

  revalidatePath("/admin/timesheets");
}
