"use server";

import { revalidatePath } from "next/cache";
import { getAdminContext } from "@/lib/admin/context";
import { getShift } from "@/lib/admin/shifts";
import { notifyAllWorkers } from "@/lib/push/notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import { londonLocalToIso } from "@/lib/time/london";
import {
  createShiftSchema,
  shiftIdSchema,
  shiftStatusSchema,
  updateShiftSchema,
  type ShiftInput,
} from "@/lib/validation/shifts";

export type ShiftFormState = { error?: string; success?: string };

function formValues(formData: FormData) {
  return {
    clientId: formData.get("clientId"),
    title: formData.get("title"),
    location: formData.get("location"),
    startLocal: formData.get("startLocal"),
    endLocal: formData.get("endLocal"),
    unpaidBreakMinutes: formData.get("unpaidBreakMinutes") ?? 0,
    payRate: formData.get("payRate") ?? 0,
    slots: formData.get("slots") ?? 1,
    bookingMode: formData.get("bookingMode") ?? "instant",
    status: formData.get("status") ?? "draft",
    notes: formData.get("notes"),
  };
}

async function clientBelongsToAgency(clientId: string, agencyId: string) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("clients")
    .select("id")
    .eq("id", clientId)
    .eq("agency_id", agencyId)
    .maybeSingle();
  return !!data;
}

function toRow(input: ShiftInput) {
  const startAt = londonLocalToIso(input.startLocal);
  const endAt = londonLocalToIso(input.endLocal);

  if (!startAt || !endAt) {
    return { error: "Enter a valid start and end time" } as const;
  }
  if (new Date(endAt) <= new Date(startAt)) {
    return { error: "End time must be after start time" } as const;
  }

  return {
    row: {
      client_id: input.clientId,
      title: input.title,
      location: input.location || null,
      start_at: startAt,
      end_at: endAt,
      unpaid_break_minutes: input.unpaidBreakMinutes,
      pay_rate: input.payRate,
      slots: input.slots,
      booking_mode: input.bookingMode,
      status: input.status,
      notes: input.notes || null,
    },
  } as const;
}

export async function createShiftAction(
  _prev: ShiftFormState,
  formData: FormData,
): Promise<ShiftFormState> {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Admin access required" };

  const parsed = createShiftSchema.safeParse(formValues(formData));
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the shift details",
    };
  }

  if (!(await clientBelongsToAgency(parsed.data.clientId, ctx.agencyId))) {
    return { error: "Client not found" };
  }

  const converted = toRow(parsed.data);
  if ("error" in converted) return { error: converted.error };

  const admin = createAdminClient();
  const { error } = await admin.from("shifts").insert({
    agency_id: ctx.agencyId,
    ...converted.row,
  });

  if (error) return { error: "Could not create shift" };

  revalidatePath("/admin/shifts");
  return { success: "Shift created." };
}

export async function updateShiftAction(
  _prev: ShiftFormState,
  formData: FormData,
): Promise<ShiftFormState> {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Admin access required" };

  const parsed = updateShiftSchema.safeParse({
    shiftId: formData.get("shiftId"),
    ...formValues(formData),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the shift details",
    };
  }

  if (!(await clientBelongsToAgency(parsed.data.clientId, ctx.agencyId))) {
    return { error: "Client not found" };
  }

  const converted = toRow(parsed.data);
  if ("error" in converted) return { error: converted.error };

  const admin = createAdminClient();
  const { error } = await admin
    .from("shifts")
    .update(converted.row)
    .eq("id", parsed.data.shiftId)
    .eq("agency_id", ctx.agencyId);

  if (error) return { error: "Could not update shift" };

  revalidatePath("/admin/shifts");
  revalidatePath(`/admin/shifts/${parsed.data.shiftId}`);
  return { success: "Shift updated." };
}

export async function setShiftStatusAction(formData: FormData): Promise<void> {
  const ctx = await getAdminContext();
  if (!ctx) return;

  const parsed = shiftStatusSchema.safeParse({
    shiftId: formData.get("shiftId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return;

  const admin = createAdminClient();
  const { error } = await admin
    .from("shifts")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.shiftId)
    .eq("agency_id", ctx.agencyId);

  if (error) return;

  if (parsed.data.status === "published") {
    const shift = await getShift(ctx.agencyId, parsed.data.shiftId);
    if (shift) {
      await notifyAllWorkers(ctx.agencyId, {
        type: "shift_published",
        title: "New shift published",
        body: `${shift.title} is now available to book.`,
        href: `/shifts/${shift.id}`,
      });
    }
  }

  revalidatePath("/admin/shifts");
  revalidatePath(`/admin/shifts/${parsed.data.shiftId}`);
}

export async function duplicateShiftAction(formData: FormData): Promise<void> {
  const ctx = await getAdminContext();
  if (!ctx) return;

  const parsed = shiftIdSchema.safeParse({ shiftId: formData.get("shiftId") });
  if (!parsed.success) return;

  const source = await getShift(ctx.agencyId, parsed.data.shiftId);
  if (!source) return;

  const admin = createAdminClient();
  await admin.from("shifts").insert({
    agency_id: ctx.agencyId,
    client_id: source.clientId,
    title: `${source.title} (copy)`,
    location: source.location,
    start_at: source.startAt,
    end_at: source.endAt,
    unpaid_break_minutes: source.unpaidBreakMinutes,
    pay_rate: source.payRate,
    slots: source.slots,
    booking_mode: source.bookingMode,
    status: "draft",
    notes: source.notes,
  });

  revalidatePath("/admin/shifts");
}
