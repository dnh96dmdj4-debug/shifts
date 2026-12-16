import { Card, CardDescription, CardHeader, CardTitle, Tag } from "@/components/ui";
import { QrCode } from "@/components/worker/qr-code";
import { getWorkerContext } from "@/lib/worker/context";
import { getMyTimesheets } from "@/lib/worker/timesheets";
import { formatLondonDateTime } from "@/lib/time/london";

export const metadata = { title: "Check-in" };
export const instant = false;

export default async function CheckInPage() {
  const ctx = await getWorkerContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Worker access required.</main>;
  }

  const timesheets = await getMyTimesheets(ctx.agencyId, ctx.userId);

  return (
    <main className="mx-auto w-full max-w-lg space-y-5 px-4 py-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Check-in</h1>
        <p className="text-sm text-stone-600">
          Show your code when you arrive and finish a shift.
        </p>
      </div>

      <QrCode />

      <Card>
        <CardHeader>
          <CardTitle>My timesheets</CardTitle>
          <CardDescription>Hours recorded from your check-ins.</CardDescription>
        </CardHeader>
        <div className="space-y-3">
          {timesheets.length === 0 ? (
            <p className="text-sm text-stone-500">No timesheets yet.</p>
          ) : (
            timesheets.map((timesheet) => (
              <div
                key={timesheet.bookingId}
                className="flex items-center justify-between gap-3 rounded-md border border-stone-200 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-stone-900">
                    {timesheet.shiftTitle ?? "Shift"}
                  </p>
                  <p className="text-xs text-stone-500">
                    {timesheet.startAt ? formatLondonDateTime(timesheet.startAt) : "—"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="text-sm font-medium">
                    {timesheet.hours.toFixed(2)}h
                  </span>
                  <Tag
                    tone={
                      timesheet.status === "approved"
                        ? "success"
                        : timesheet.status === "exported"
                          ? "neutral"
                          : "warning"
                    }
                  >
                    {timesheet.status}
                  </Tag>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </main>
  );
}
