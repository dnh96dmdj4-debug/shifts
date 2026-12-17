"use server";

import { revalidatePath } from "next/cache";
import { getWorkerContext } from "@/lib/worker/context";
import { notifyWorkers } from "@/lib/push/notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  availabilitySchema,
  bookingIdSchema,
  shiftIdSchema,
} from "@/lib/validation/worker-app";

export type WorkerActionState = { error?: string; success?: string };

export async function bookShiftAction(
  _prev: WorkerActionState,
  formData: FormData,
): Promise<WorkerActionState> {
  const ctx = await getWorkerContext();
  if (!ctx) return { error: "Worker access required" };

  const parsed = shiftIdSchema.safeParse({ shiftId: formData.get("shiftId") });
  if (!parsed.success) return { error: "Invalid shift" };

  const admin = createAdminClient();
  const { data: shift } = await admin
    .from("shifts")
    .select("id, agency_id, status, slots, booking_mode, start_at, title")
    .eq("id", parsed.data.shiftId)
    .eq("agency_id", ctx.agencyId)
    .eq("status", "published")
    .maybeSingle();

  if (!shift) return { error: "This shift is not available" };
  if (new Date(shift.start_at) <= new Date()) {
    return { error: "This shift has already started" };
  }

  const { data: bookings } = await admin
    .from("shift_bookings")
    .select("id, worker_id, status")
    .eq("shift_id", shift.id)
    .eq("agency_id", ctx.agencyId);

  const active = (bookings ?? []).filter(
    (booking) => booking.status !== "cancelled" && booking.status !== "declined",
  );
  const mine = active.find((booking) => booking.worker_id === ctx.userId);

  if (mine) return { error: "You already have a booking for this shift" };
  if (active.length >= shift.slots) return { error: "This shift is full" };

  const status = shift.booking_mode === "instant" ? "confirmed" : "pending";
  const { error } = await admin.from("shift_bookings").upsert(
    {
      agency_id: ctx.agencyId,
      shift_id: shift.id,
      worker_id: ctx.userId,
      status,
    },
    { onConflict: "shift_id,worker_id" },
  );

  if (error) return { error: "Could not book this shift" };

  await notifyWorkers(ctx.agencyId, [ctx.userId], {
    type: "booking",
    title: status === "confirmed" ? "Booking confirmed" : "Booking requested",
    body: `${shift.title} ${status === "confirmed" ? "is confirmed." : "is waiting for your agency to confirm."}`,
    href: `/shifts/${shift.id}`,
  });

  revalidatePath("/shifts");
  revalidatePath(`/shifts/${shift.id}`);
  return {
    success:
      status === "confirmed"
        ? "Shift booked. It is confirmed."
        : "Request sent. Your agency will confirm shortly.",
  };
}

export async function cancelBookingAction(
  _prev: WorkerActionState,
  formData: FormData,
): Promise<WorkerActionState> {
  const ctx = await getWorkerContext();
  if (!ctx) return { error: "Worker access required" };

  const parsed = bookingIdSchema.safeParse({ bookingId: formData.get("bookingId") });
  if (!parsed.success) return { error: "Invalid booking" };

  const admin = createAdminClient();
  const { data: booking } = await admin
    .from("shift_bookings")
    .select("id, shift_id, status")
    .eq("id", parsed.data.bookingId)
    .eq("worker_id", ctx.userId)
    .eq("agency_id", ctx.agencyId)
    .maybeSingle();

  if (!booking) return { error: "Booking not found" };
  if (booking.status === "cancelled") return { error: "Booking already cancelled" };

  const { data: shift } = await admin
    .from("shifts")
    .select("start_at")
    .eq("id", booking.shift_id)
    .eq("agency_id", ctx.agencyId)
    .maybeSingle();

  if (shift && new Date(shift.start_at) <= new Date()) {
    return { error: "You cannot cancel a shift that has started" };
  }

  const { error } = await admin
    .from("shift_bookings")
    .update({ status: "cancelled" })
    .eq("id", booking.id)
    .eq("worker_id", ctx.userId)
    .eq("agency_id", ctx.agencyId);

  if (error) return { error: "Could not cancel booking" };

  revalidatePath("/shifts");
  revalidatePath(`/shifts/${booking.shift_id}`);
  return { success: "Booking cancelled." };
}

export async function setAvailabilityAction(
  _prev: WorkerActionState,
  formData: FormData,
): Promise<WorkerActionState> {
  const ctx = await getWorkerContext();
  if (!ctx) return { error: "Worker access required" };

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("slots") ?? "[]"));
  } catch {
    return { error: "Invalid availability" };
  }

  const parsed = availabilitySchema.safeParse({ slots: raw });
  if (!parsed.success) return { error: "Invalid availability" };

  const unique = [
    ...new Map(
      parsed.data.slots.map((slot) => [`${slot.weekday}-${slot.period}`, slot]),
    ).values(),
  ];

  const admin = createAdminClient();
  const { error: deleteError } = await admin
    .from("availability")
    .delete()
    .eq("worker_id", ctx.userId)
    .eq("agency_id", ctx.agencyId);

  if (deleteError) return { error: "Could not save availability" };

  if (unique.length > 0) {
    const { error } = await admin.from("availability").insert(
      unique.map((slot) => ({
        agency_id: ctx.agencyId,
        worker_id: ctx.userId,
        weekday: slot.weekday,
        period: slot.period,
      })),
    );
    if (error) return { error: "Could not save availability" };
  }

  revalidatePath("/availability");
  return { success: "Availability saved." };
}
