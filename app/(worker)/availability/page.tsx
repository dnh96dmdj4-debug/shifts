import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { AvailabilityForm } from "@/components/worker/availability-form";
import { getWorkerContext } from "@/lib/worker/context";
import { getAvailability } from "@/lib/worker/availability";

export const metadata = { title: "Availability" };
export const instant = false;

export default async function AvailabilityPage() {
  const ctx = await getWorkerContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Worker access required.</main>;
  }

  const initial = await getAvailability(ctx.agencyId, ctx.userId);

  return (
    <main className="mx-auto w-full max-w-lg space-y-5 px-4 py-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Availability
        </h1>
        <p className="text-sm text-stone-600">
          Tell us when you can normally work. You can still book outside these times.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Regular times</CardTitle>
          <CardDescription>Choose all that apply.</CardDescription>
        </CardHeader>
        <AvailabilityForm initial={initial} />
      </Card>
    </main>
  );
}
