import { decideBookingAction } from "@/lib/admin/booking-actions";
import type { ShiftBookingItem } from "@/lib/admin/shift-bookings";
import { Button, Card, Table, TBody, TD, TH, THead, TR, Tag } from "@/components/ui";
import { formatLondonDateTime } from "@/lib/time/london";

function tone(status: ShiftBookingItem["status"]) {
  if (status === "confirmed") return "success" as const;
  if (status === "pending") return "warning" as const;
  if (status === "declined" || status === "cancelled") return "danger" as const;
  return "neutral" as const;
}

export function ShiftBookings({ bookings }: { bookings: ShiftBookingItem[] }) {
  return (
    <Card className="p-0">
      {bookings.length === 0 ? (
        <p className="p-5 text-sm text-stone-500">No bookings yet.</p>
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Worker</TH>
              <TH>Requested</TH>
              <TH>Status</TH>
              <TH aria-label="Actions" />
            </TR>
          </THead>
          <TBody>
            {bookings.map((booking) => (
              <TR key={booking.id}>
                <TD>
                  <span className="font-medium">{booking.workerName ?? "—"}</span>
                  <span className="block text-xs text-stone-500">
                    {booking.workerEmail ?? "—"}
                  </span>
                </TD>
                <TD>{formatLondonDateTime(booking.createdAt)}</TD>
                <TD>
                  <Tag tone={tone(booking.status)}>{booking.status}</Tag>
                </TD>
                <TD>
                  {booking.status === "pending" ? (
                    <div className="flex justify-end gap-2">
                      <form action={decideBookingAction}>
                        <input type="hidden" name="bookingId" value={booking.id} />
                        <input type="hidden" name="decision" value="confirmed" />
                        <Button type="submit" size="sm">
                          Confirm
                        </Button>
                      </form>
                      <form action={decideBookingAction}>
                        <input type="hidden" name="bookingId" value={booking.id} />
                        <input type="hidden" name="decision" value="declined" />
                        <Button type="submit" variant="ghost" size="sm">
                          Decline
                        </Button>
                      </form>
                    </div>
                  ) : null}
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
    </Card>
  );
}
