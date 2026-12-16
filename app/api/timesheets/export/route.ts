import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getAdminContext } from "@/lib/admin/context";
import { getTimesheets } from "@/lib/admin/timesheets";
import { toCsv } from "@/lib/csv/serialize";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatLondonDateTime } from "@/lib/time/london";
import { uuidSchema } from "@/lib/validation/index";

const idsSchema = z.array(uuidSchema).min(1).max(500);

export async function GET(request: Request) {
  const ctx = await getAdminContext();
  if (!ctx) {
    return new Response("Admin access required", { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const parsed = idsSchema.safeParse(searchParams.getAll("id"));
  if (!parsed.success) {
    return new Response("Invalid timesheet selection", { status: 400 });
  }

  const all = await getTimesheets(ctx.agencyId);
  const selected = all.filter((row) => parsed.data.includes(row.bookingId));
  if (selected.length === 0) {
    return new Response("No timesheets selected", { status: 404 });
  }
  if (selected.some((row) => row.status !== "approved")) {
    return new Response("Only approved timesheets can be exported", { status: 400 });
  }

  const rows: Array<Array<string | number | null>> = [
    ["worker", "client", "shift", "start", "hours", "status", "adjusted"],
    ...selected.map((row) => [
      row.workerName,
      row.clientName,
      row.shiftTitle,
      row.startAt ? formatLondonDateTime(row.startAt) : "",
      row.hours.toFixed(2),
      row.status,
      row.adjusted ? "yes" : "no",
    ]),
  ];

  const batchId = crypto.randomUUID();
  const admin = createAdminClient();
  const { error } = await admin
    .from("timesheets")
    .update({
      status: "exported",
      exported_at: new Date().toISOString(),
      export_batch_id: batchId,
    })
    .eq("agency_id", ctx.agencyId)
    .in(
      "booking_id",
      selected.map((row) => row.bookingId),
    );

  if (error) {
    return new Response("Could not record the export", { status: 500 });
  }

  revalidatePath("/admin/timesheets");

  return new Response(toCsv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="timesheets-${batchId.slice(0, 8)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
