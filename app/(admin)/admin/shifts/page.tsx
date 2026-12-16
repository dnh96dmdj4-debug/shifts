import Link from "next/link";
import { Button } from "@/components/ui";
import { ShiftsTable } from "@/components/admin/shifts-table";
import { getAdminContext } from "@/lib/admin/context";
import { getShifts } from "@/lib/admin/shifts";

export const metadata = { title: "Shifts" };
export const instant = false;

export default async function ShiftsPage() {
  const ctx = await getAdminContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Admin access required.</main>;
  }

  const shifts = await getShifts(ctx.agencyId);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Shifts</h1>
          <p className="text-sm text-stone-600">
            Create, publish and duplicate shifts for your clients.
          </p>
        </div>
        <Link href="/admin/shifts/new">
          <Button>Create shift</Button>
        </Link>
      </div>

      <ShiftsTable shifts={shifts} />
    </main>
  );
}
