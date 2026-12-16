import Link from "next/link";
import { Button, Card, CardHeader, CardTitle, Tag } from "@/components/ui";
import { ShiftForm } from "@/components/admin/shift-form";
import { getAdminContext } from "@/lib/admin/context";
import { getClients } from "@/lib/admin/clients";
import { getShift } from "@/lib/admin/shifts";

export const metadata = { title: "Shift details" };
export const instant = false;

export default async function ShiftDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getAdminContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Admin access required.</main>;
  }

  const [shift, clients] = await Promise.all([
    getShift(ctx.agencyId, id),
    getClients(ctx.agencyId),
  ]);

  if (!shift) {
    return <main className="p-6 text-sm text-stone-600">Shift not found.</main>;
  }

  return (
    <main className="mx-auto w-full max-w-3xl space-y-5 px-6 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
              {shift.title}
            </h1>
            <Tag tone={shift.status === "published" ? "success" : "neutral"}>
              {shift.status}
            </Tag>
          </div>
          <p className="text-sm text-stone-600">Update details or change the status.</p>
        </div>
        <Link href="/admin/shifts">
          <Button variant="secondary">Back</Button>
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Shift details</CardTitle>
        </CardHeader>
        <ShiftForm clients={clients} shift={shift} />
      </Card>
    </main>
  );
}
