import { TimesheetsTable } from "@/components/admin/timesheets-table";
import { getAdminContext } from "@/lib/admin/context";
import { getTimesheets } from "@/lib/admin/timesheets";

export const metadata = { title: "Timesheets" };
export const instant = false;

export default async function TimesheetsPage() {
  const ctx = await getAdminContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Admin access required.</main>;
  }

  const timesheets = await getTimesheets(ctx.agencyId);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <div className="mb-6 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Timesheets
        </h1>
        <p className="text-sm text-stone-600">
          Check hours, approve timesheets and export them as CSV.
        </p>
      </div>

      <TimesheetsTable timesheets={timesheets} />
    </main>
  );
}
