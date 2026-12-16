import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import type { BookingMode, BookingStatus } from "@/lib/supabase/database.types";

export type WorkerShift = {
  id: string;
  title: string;
  clientName: string | null;
  location: string | null;
  startAt: string;
  endAt: string;
  payRate: number;
  slots: number;
  booked: number;
  bookingMode: BookingMode;
  myBookingId: string | null;
  myBookingStatus: BookingStatus | null;
};

type BookingRow = {
  id: string;
  shift_id: string;
  worker_id: string;
  status: BookingStatus;
};

function buildShiftMap(
  shifts: Array<{
    id: string;
    title: string;
    client_id: string;
    location: string | null;
    start_at: string;
    end_at: string;
    pay_rate: number;
    slots: number;
    booking_mode: BookingMode;
  }>,
  clientNames: Map<string, string>,
  bookings: BookingRow[],
  workerId: string,
): WorkerShift[] {
  const bookedByShift = new Map<string, number>();
  const mineByShift = new Map<string, BookingRow>();

  for (const booking of bookings) {
    if (booking.status === "cancelled" || booking.status === "declined") continue;
    bookedByShift.set(booking.shift_id, (bookedByShift.get(booking.shift_id) ?? 0) + 1);
    if (booking.worker_id === workerId) {
      mineByShift.set(booking.shift_id, booking);
    }
  }

  return shifts.map((shift) => {
    const mine = mineByShift.get(shift.id) ?? null;
    return {
      id: shift.id,
      title: shift.title,
      clientName: clientNames.get(shift.client_id) ?? null,
      location: shift.location,
      startAt: shift.start_at,
      endAt: shift.end_at,
      payRate: shift.pay_rate,
      slots: shift.slots,
      booked: bookedByShift.get(shift.id) ?? 0,
      bookingMode: shift.booking_mode,
      myBookingId: mine?.id ?? null,
      myBookingStatus: mine?.status ?? null,
    };
  });
}

async function loadSupport(agencyId: string) {
  const admin = createAdminClient();
  const [clientResult, bookingResult] = await Promise.all([
    admin.from("clients").select("id, name").eq("agency_id", agencyId),
    admin
      .from("shift_bookings")
      .select("id, shift_id, worker_id, status")
      .eq("agency_id", agencyId),
  ]);

  return {
    clientNames: new Map(
      (clientResult.data ?? []).map((client) => [client.id, client.name]),
    ),
    bookings: (bookingResult.data ?? []) as BookingRow[],
  };
}

export async function getAvailableShifts(
  agencyId: string,
  workerId: string,
): Promise<WorkerShift[]> {
  const admin = createAdminClient();
  const [shiftResult, support] = await Promise.all([
    admin
      .from("shifts")
      .select(
        "id, title, client_id, location, start_at, end_at, pay_rate, slots, booking_mode",
      )
      .eq("agency_id", agencyId)
      .eq("status", "published")
      .gte("start_at", new Date().toISOString())
      .order("start_at", { ascending: true }),
    loadSupport(agencyId),
  ]);

  return buildShiftMap(
    shiftResult.data ?? [],
    support.clientNames,
    support.bookings,
    workerId,
  );
}

export async function getMyBookings(
  agencyId: string,
  workerId: string,
): Promise<WorkerShift[]> {
  const admin = createAdminClient();
  const [bookingResult, support] = await Promise.all([
    admin
      .from("shift_bookings")
      .select("id, shift_id, worker_id, status")
      .eq("agency_id", agencyId)
      .eq("worker_id", workerId)
      .in("status", ["pending", "confirmed", "waitlist"]),
    loadSupport(agencyId),
  ]);

  const shiftIds = [
    ...new Set((bookingResult.data ?? []).map((booking) => booking.shift_id)),
  ];
  if (shiftIds.length === 0) return [];

  const { data: shifts } = await admin
    .from("shifts")
    .select(
      "id, title, client_id, location, start_at, end_at, pay_rate, slots, booking_mode",
    )
    .eq("agency_id", agencyId)
    .in("id", shiftIds)
    .order("start_at", { ascending: true });

  return buildShiftMap(shifts ?? [], support.clientNames, support.bookings, workerId);
}

export async function getWorkerShift(
  agencyId: string,
  shiftId: string,
  workerId: string,
): Promise<WorkerShift | null> {
  const admin = createAdminClient();
  const [shiftResult, support] = await Promise.all([
    admin
      .from("shifts")
      .select(
        "id, title, client_id, location, start_at, end_at, pay_rate, slots, booking_mode, status",
      )
      .eq("id", shiftId)
      .eq("agency_id", agencyId)
      .maybeSingle(),
    loadSupport(agencyId),
  ]);

  const shift = shiftResult.data;
  if (!shift) return null;

  return (
    buildShiftMap(
      [
        {
          id: shift.id,
          title: shift.title,
          client_id: shift.client_id,
          location: shift.location,
          start_at: shift.start_at,
          end_at: shift.end_at,
          pay_rate: shift.pay_rate,
          slots: shift.slots,
          booking_mode: shift.booking_mode,
        },
      ],
      support.clientNames,
      support.bookings,
      workerId,
    )[0] ?? null
  );
}
