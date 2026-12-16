import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { BookingMode, ShiftStatus } from "@/lib/supabase/database.types";

export type ShiftListItem = {
  id: string;
  title: string;
  clientName: string | null;
  startAt: string;
  endAt: string;
  status: ShiftStatus;
  slots: number;
  booked: number;
  payRate: number;
  bookingMode: BookingMode;
};

export type ShiftDetail = {
  id: string;
  clientId: string;
  title: string;
  location: string | null;
  startAt: string;
  endAt: string;
  unpaidBreakMinutes: number;
  payRate: number;
  slots: number;
  bookingMode: BookingMode;
  status: ShiftStatus;
  notes: string | null;
};

function toShiftDetail(row: {
  id: string;
  client_id: string;
  title: string;
  location: string | null;
  start_at: string;
  end_at: string;
  unpaid_break_minutes: number;
  pay_rate: number;
  slots: number;
  booking_mode: BookingMode;
  status: ShiftStatus;
  notes: string | null;
}): ShiftDetail {
  return {
    id: row.id,
    clientId: row.client_id,
    title: row.title,
    location: row.location,
    startAt: row.start_at,
    endAt: row.end_at,
    unpaidBreakMinutes: row.unpaid_break_minutes,
    payRate: row.pay_rate,
    slots: row.slots,
    bookingMode: row.booking_mode,
    status: row.status,
    notes: row.notes,
  };
}

export async function getShifts(agencyId: string): Promise<ShiftListItem[]> {
  const admin = createAdminClient();
  const [shiftResult, clientResult, bookingResult] = await Promise.all([
    admin
      .from("shifts")
      .select(
        "id, title, client_id, start_at, end_at, status, slots, pay_rate, booking_mode",
      )
      .eq("agency_id", agencyId)
      .order("start_at", { ascending: true }),
    admin.from("clients").select("id, name").eq("agency_id", agencyId),
    admin
      .from("shift_bookings")
      .select("shift_id, status")
      .eq("agency_id", agencyId)
      .neq("status", "cancelled")
      .neq("status", "declined"),
  ]);

  const clientNames = new Map(
    (clientResult.data ?? []).map((client) => [client.id, client.name]),
  );
  const bookedByShift = new Map<string, number>();
  for (const booking of bookingResult.data ?? []) {
    bookedByShift.set(booking.shift_id, (bookedByShift.get(booking.shift_id) ?? 0) + 1);
  }

  return (shiftResult.data ?? []).map((shift) => ({
    id: shift.id,
    title: shift.title,
    clientName: clientNames.get(shift.client_id) ?? null,
    startAt: shift.start_at,
    endAt: shift.end_at,
    status: shift.status,
    slots: shift.slots,
    booked: bookedByShift.get(shift.id) ?? 0,
    payRate: shift.pay_rate,
    bookingMode: shift.booking_mode,
  }));
}

export async function getShift(
  agencyId: string,
  shiftId: string,
): Promise<ShiftDetail | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("shifts")
    .select(
      "id, client_id, title, location, start_at, end_at, unpaid_break_minutes, pay_rate, slots, booking_mode, status, notes",
    )
    .eq("id", shiftId)
    .eq("agency_id", agencyId)
    .maybeSingle();

  return data ? toShiftDetail(data) : null;
}
