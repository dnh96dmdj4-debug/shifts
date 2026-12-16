import Link from "next/link";
import { Button, Card, CardHeader, CardTitle } from "@/components/ui";
import { ShiftForm } from "@/components/admin/shift-form";
import { getAdminContext } from "@/lib/admin/context";
import { getClients } from "@/lib/admin/clients";

export const metadata = { title: "Create shift" };
export const instant = false;

export default async function NewShiftPage() {
  const ctx = await getAdminContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Admin access required.</main>;
  }

  const clients = await getClients(ctx.agencyId);

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-6 py-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Create shift
          </h1>
          <p className="text-sm text-stone-600">
            Times use UK local time and adjust for daylight saving.
          </p>
        </div>
        <Link href="/admin/shifts">
          <Button variant="secondary">Back</Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Shift details</CardTitle>
        </CardHeader>
        <ShiftForm clients={clients} />
      </Card>
    </main>
  );
}
