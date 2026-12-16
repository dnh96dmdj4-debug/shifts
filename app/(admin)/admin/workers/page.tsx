import Link from "next/link";
import { Button } from "@/components/ui";
import { WorkersTable } from "@/components/admin/workers-table";
import { getAdminContext } from "@/lib/admin/context";
import { getWorkers } from "@/lib/admin/workers";

export const metadata = { title: "Workers" };
export const instant = false;

export default async function WorkersPage() {
  const ctx = await getAdminContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Admin access required.</main>;
  }

  const workers = await getWorkers(ctx.agencyId);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Workers
          </h1>
          <p className="text-sm text-stone-600">Manage your agency workforce.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/admin/workers/import">
            <Button variant="secondary">Import CSV</Button>
          </Link>
          <Link href="/admin/workers/new">
            <Button>Add worker</Button>
          </Link>
        </div>
      </div>

      <WorkersTable workers={workers} />
    </main>
  );
}
