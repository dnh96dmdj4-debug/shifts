import Link from "next/link";
import { duplicateShiftAction, setShiftStatusAction } from "@/lib/admin/shift-actions";
import type { ShiftListItem } from "@/lib/admin/shifts";
import { Button, Card, Table, TBody, TD, TH, THead, TR, Tag } from "@/components/ui";
import { formatLondonDateTime } from "@/lib/time/london";

function statusTone(status: ShiftListItem["status"]) {
  if (status === "published") return "success" as const;
  if (status === "cancelled") return "danger" as const;
  return "neutral" as const;
}

export function ShiftsTable({ shifts }: { shifts: ShiftListItem[] }) {
  return (
    <Card className="p-0">
      {shifts.length === 0 ? (
        <p className="p-5 text-sm text-stone-500">No shifts yet.</p>
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Shift</TH>
              <TH>When</TH>
              <TH>Booked</TH>
              <TH>Mode</TH>
              <TH>Status</TH>
              <TH aria-label="Actions" />
            </TR>
          </THead>
          <TBody>
            {shifts.map((shift) => (
              <TR key={shift.id}>
                <TD>
                  <Link
                    href={`/admin/shifts/${shift.id}`}
                    className="font-medium underline"
                  >
                    {shift.title}
                  </Link>
                  <p className="text-xs text-stone-500">{shift.clientName ?? "—"}</p>
                </TD>
                <TD>
                  <span className="block">{formatLondonDateTime(shift.startAt)}</span>
                  <span className="block text-xs text-stone-500">
                    to {formatLondonDateTime(shift.endAt)}
                  </span>
                </TD>
                <TD>
                  {shift.booked}/{shift.slots}
                </TD>
                <TD>{shift.bookingMode === "instant" ? "Instant" : "Approval"}</TD>
                <TD>
                  <Tag tone={statusTone(shift.status)}>{shift.status}</Tag>
                </TD>
                <TD>
                  <div className="flex justify-end gap-2">
                    <form action={setShiftStatusAction}>
                      <input type="hidden" name="shiftId" value={shift.id} />
                      <input
                        type="hidden"
                        name="status"
                        value={shift.status === "published" ? "draft" : "published"}
                      />
                      <Button type="submit" variant="ghost" size="sm">
                        {shift.status === "published" ? "Unpublish" : "Publish"}
                      </Button>
                    </form>
                    <form action={duplicateShiftAction}>
                      <input type="hidden" name="shiftId" value={shift.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        Duplicate
                      </Button>
                    </form>
                    <Link href={`/admin/shifts/${shift.id}`}>
                      <Button variant="ghost" size="sm">
                        Edit
                      </Button>
                    </Link>
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
    </Card>
  );
}
