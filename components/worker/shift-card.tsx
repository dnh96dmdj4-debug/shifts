import Link from "next/link";
import { BookingButton } from "@/components/worker/booking-button";
import { CancelBookingButton } from "@/components/worker/cancel-booking-button";
import { Card, Tag } from "@/components/ui";
import type { WorkerShift } from "@/lib/worker/shifts";
import { formatLondonDateTime } from "@/lib/time/london";

export function ShiftCard({ shift }: { shift: WorkerShift }) {
  const isBooked = !!shift.myBookingStatus;
  const isFull = shift.booked >= shift.slots;

  return (
    <Card>
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Link
              href={`/shifts/${shift.id}`}
              className="text-base font-semibold text-stone-900 underline"
            >
              {shift.title}
            </Link>
            <p className="text-sm text-stone-600">{shift.clientName ?? "Client"}</p>
          </div>
          {isBooked ? (
            <Tag tone={shift.myBookingStatus === "confirmed" ? "success" : "warning"}>
              {shift.myBookingStatus}
            </Tag>
          ) : isFull ? (
            <Tag tone="neutral">full</Tag>
          ) : null}
        </div>

        <div className="space-y-1 text-sm text-stone-700">
          <p>{formatLondonDateTime(shift.startAt)}</p>
          <p className="text-stone-500">to {formatLondonDateTime(shift.endAt)}</p>
          {shift.location ? <p className="text-stone-500">{shift.location}</p> : null}
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="font-medium text-stone-900">
            £{shift.payRate.toFixed(2)} per hour
          </span>
          <span className="text-stone-500">
            {shift.booked}/{shift.slots} places
          </span>
        </div>

        {isBooked ? (
          <CancelBookingButton bookingId={shift.myBookingId!} />
        ) : isFull ? (
          <p className="text-sm text-stone-500">All places are taken.</p>
        ) : (
          <BookingButton shiftId={shift.id} />
        )}
      </div>
    </Card>
  );
}
