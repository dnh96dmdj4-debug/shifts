import Link from "next/link";
import { Button, Card, CardHeader, CardTitle, Tag } from "@/components/ui";
import { BookingButton } from "@/components/worker/booking-button";
import { CancelBookingButton } from "@/components/worker/cancel-booking-button";
import { getWorkerContext } from "@/lib/worker/context";
import { getWorkerShift } from "@/lib/worker/shifts";
import { formatLondonDateTime } from "@/lib/time/london";

export const metadata = { title: "Shift details" };
export const instant = false;

export default async function WorkerShiftDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getWorkerContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Worker access required.</main>;
  }

  const shift = await getWorkerShift(ctx.agencyId, id, ctx.userId);
  if (!shift) {
    return <main className="p-6 text-sm text-stone-600">Shift not found.</main>;
  }

  return (
    <main className="mx-auto w-full max-w-lg space-y-5 px-4 py-6">
      <Link href="/shifts">
        <Button variant="ghost" size="sm">
          Back to shifts
        </Button>
      </Link>

      <Card>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <CardTitle>{shift.title}</CardTitle>
            {shift.myBookingStatus ? (
              <Tag tone={shift.myBookingStatus === "confirmed" ? "success" : "warning"}>
                {shift.myBookingStatus}
              </Tag>
            ) : null}
          </div>
        </CardHeader>

        <div className="space-y-4 text-sm">
          <div>
            <p className="text-stone-500">Client</p>
            <p className="font-medium text-stone-900">{shift.clientName ?? "—"}</p>
          </div>
          <div>
            <p className="text-stone-500">When</p>
            <p className="font-medium text-stone-900">
              {formatLondonDateTime(shift.startAt)}
            </p>
            <p className="text-stone-600">{formatLondonDateTime(shift.endAt)}</p>
          </div>
          {shift.location ? (
            <div>
              <p className="text-stone-500">Location</p>
              <p className="font-medium text-stone-900">{shift.location}</p>
            </div>
          ) : null}
          <div>
            <p className="text-stone-500">Pay</p>
            <p className="font-medium text-stone-900">
              £{shift.payRate.toFixed(2)} per hour
            </p>
          </div>
          <div>
            <p className="text-stone-500">Booking</p>
            <p className="font-medium text-stone-900">
              {shift.bookingMode === "instant"
                ? "Confirmed straight away"
                : "Your agency confirms requests"}
            </p>
            <p className="text-stone-600">
              {shift.booked} of {shift.slots} places taken
            </p>
          </div>

          {shift.myBookingId ? (
            <CancelBookingButton bookingId={shift.myBookingId} />
          ) : shift.booked >= shift.slots ? (
            <p className="text-sm text-stone-500">This shift is full.</p>
          ) : (
            <BookingButton shiftId={shift.id} />
          )}
        </div>
      </Card>
    </main>
  );
}
