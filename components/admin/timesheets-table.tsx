"use client";

import { useState } from "react";
import { approveTimesheetAction } from "@/lib/admin/timesheet-actions";
import type { TimesheetItem } from "@/lib/admin/timesheets";
import { TimesheetHoursForm } from "@/components/admin/timesheet-hours-form";
import { Button, Card, Table, TBody, TD, TH, THead, TR, Tag } from "@/components/ui";
import { formatLondonDateTime } from "@/lib/time/london";

function statusTone(status: TimesheetItem["status"]) {
  if (status === "approved") return "success" as const;
  if (status === "exported") return "neutral" as const;
  return "warning" as const;
}

export function TimesheetsTable({ timesheets }: { timesheets: TimesheetItem[] }) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const approvedIds = timesheets
    .filter((timesheet) => timesheet.status === "approved")
    .map((timesheet) => timesheet.bookingId);

  function toggle(id: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="space-y-4">
      <form action="/api/timesheets/export" method="get" className="flex justify-end">
        {approvedIds
          .filter((id) => selected.has(id))
          .map((id) => (
            <input key={id} type="hidden" name="id" value={id} />
          ))}
        <Button type="submit" variant="secondary" disabled={selected.size === 0}>
          Export selected
        </Button>
      </form>

      <Card className="p-0">
        {timesheets.length === 0 ? (
          <p className="p-5 text-sm text-stone-500">No timesheets yet.</p>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH aria-label="Select" />
                <TH>Worker</TH>
                <TH>Shift</TH>
                <TH>Hours</TH>
                <TH>Status</TH>
                <TH aria-label="Actions" />
              </TR>
            </THead>
            <TBody>
              {timesheets.map((timesheet) => (
                <TR key={timesheet.bookingId}>
                  <TD>
                    {timesheet.status === "approved" ? (
                      <input
                        type="checkbox"
                        checked={selected.has(timesheet.bookingId)}
                        onChange={() => toggle(timesheet.bookingId)}
                        aria-label={`Export timesheet for ${timesheet.workerName ?? "worker"}`}
                      />
                    ) : null}
                  </TD>
                  <TD>
                    <span className="font-medium">{timesheet.workerName ?? "—"}</span>
                    <span className="block text-xs text-stone-500">
                      {timesheet.clientName ?? "—"}
                    </span>
                  </TD>
                  <TD>
                    <span>{timesheet.shiftTitle ?? "—"}</span>
                    <span className="block text-xs text-stone-500">
                      {timesheet.startAt ? formatLondonDateTime(timesheet.startAt) : "—"}
                    </span>
                  </TD>
                  <TD>
                    <TimesheetHoursForm
                      bookingId={timesheet.bookingId}
                      hours={timesheet.hours}
                    />
                    {timesheet.adjusted ? (
                      <span className="text-xs text-stone-500">Adjusted</span>
                    ) : null}
                  </TD>
                  <TD>
                    <Tag tone={statusTone(timesheet.status)}>{timesheet.status}</Tag>
                  </TD>
                  <TD>
                    {timesheet.status === "pending" ? (
                      <form action={approveTimesheetAction}>
                        <input
                          type="hidden"
                          name="bookingId"
                          value={timesheet.bookingId}
                        />
                        <input type="hidden" name="status" value="approved" />
                        <Button type="submit" size="sm">
                          Approve
                        </Button>
                      </form>
                    ) : timesheet.status === "approved" ? (
                      <form action={approveTimesheetAction}>
                        <input
                          type="hidden"
                          name="bookingId"
                          value={timesheet.bookingId}
                        />
                        <input type="hidden" name="status" value="pending" />
                        <Button type="submit" variant="ghost" size="sm">
                          Return to pending
                        </Button>
                      </form>
                    ) : null}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
