"use server";

import { revalidatePath } from "next/cache";
import { getAdminContext } from "@/lib/admin/context";
import { notifyWorkers } from "@/lib/push/notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import { bookingDecisionSchema } from "@/lib/validation/bookings";

export async function decideBookingAction(formData: FormData): Promise<void> {
  const ctx = await getAdminContext();
  if (!ctx) return;

  const parsed = bookingDecisionSchema.safeParse({
    bookingId: formData.get("bookingId"),
    decision: formData.get("decision"),
  });
  if (!parsed.success) return;

  const admin = createAdminClient();
  const { data: booking } = await admin
    .from("shift_bookings")
    .select("id, shift_id, worker_id, status")
    .eq("id", parsed.data.bookingId)
    .eq("agency_id", ctx.agencyId)
    .maybeSingle();

  if (!booking || booking.status !== "pending") return;

  const { data: shift } = await admin
    .from("shifts")
    .select("id, title, slots")
    .eq("id", booking.shift_id)
    .eq("agency_id", ctx.agencyId)
    .maybeSingle();
  if (!shift) return;

  if (parsed.data.decision === "confirmed") {
    const { data: confirmed } = await admin
      .from("shift_bookings")
      .select("id")
      .eq("agency_id", ctx.agencyId)
      .eq("shift_id", shift.id)
      .eq("status", "confirmed");

    if ((confirmed ?? []).length >= shift.slots) return;
  }

  const { error } = await admin
    .from("shift_bookings")
    .update({ status: parsed.data.decision })
    .eq("id", booking.id)
    .eq("agency_id", ctx.agencyId)
    .eq("status", "pending");

  if (error) return;

  await notifyWorkers(ctx.agencyId, [booking.worker_id], {
    type: "booking_decision",
    title:
      parsed.data.decision === "confirmed" ? "Booking confirmed" : "Booking declined",
    body:
      parsed.data.decision === "confirmed"
        ? `${shift.title} has been confirmed.`
        : `${shift.title} was not approved this time.`,
    href: `/shifts/${shift.id}`,
  });

  revalidatePath(`/admin/shifts/${shift.id}`);
  revalidatePath("/admin/shifts");
}
