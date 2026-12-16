import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { ShiftCard } from "@/components/worker/shift-card";
import { getWorkerContext } from "@/lib/worker/context";
import { getAvailableShifts, getMyBookings } from "@/lib/worker/shifts";

export const metadata = { title: "Shifts" };
export const instant = false;

export default async function WorkerShiftsPage() {
  const ctx = await getWorkerContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Worker access required.</main>;
  }

  const [available, booked] = await Promise.all([
    getAvailableShifts(ctx.agencyId, ctx.userId),
    getMyBookings(ctx.agencyId, ctx.userId),
  ]);

  return (
    <main className="mx-auto w-full max-w-lg space-y-8 px-4 py-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Shifts</h1>
        <p className="text-sm text-stone-600">Hello, {ctx.fullName}.</p>
      </div>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">My bookings</h2>
          <p className="text-sm text-stone-600">Shifts you have already booked.</p>
        </div>
        {booked.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No bookings yet</CardTitle>
              <CardDescription>Choose a shift below to get started.</CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="space-y-3">
            {booked.map((shift) => (
              <ShiftCard key={shift.id} shift={shift} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">Available shifts</h2>
          <p className="text-sm text-stone-600">Published shifts at your agency.</p>
        </div>
        {available.length === 0 ? (
          <Card>
            <CardHeader>
              <CardTitle>No shifts available</CardTitle>
              <CardDescription>
                Check back when your agency publishes more.
              </CardDescription>
            </CardHeader>
          </Card>
        ) : (
          <div className="space-y-3">
            {available.map((shift) => (
              <ShiftCard key={shift.id} shift={shift} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
