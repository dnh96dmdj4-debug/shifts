import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { getWorkerContext } from "@/lib/worker/context";
import { getMyPayslips } from "@/lib/worker/payslips";

export const metadata = { title: "Payslips" };
export const instant = false;

export default async function PayslipsPage() {
  const ctx = await getWorkerContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Worker access required.</main>;
  }

  const payslips = await getMyPayslips(ctx.agencyId, ctx.userId);

  return (
    <main className="mx-auto w-full max-w-lg space-y-5 px-4 py-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Payslips</h1>
        <p className="text-sm text-stone-600">
          Open your payslips with a private link that expires after an hour.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your payslips</CardTitle>
          <CardDescription>Listed by pay period, newest first.</CardDescription>
        </CardHeader>

        <div className="space-y-3">
          {payslips.length === 0 ? (
            <p className="text-sm text-stone-500">No payslips yet.</p>
          ) : (
            payslips.map((payslip) => (
              <div
                key={payslip.id}
                className="flex items-center justify-between gap-3 rounded-md border border-stone-200 p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-stone-900">
                    {payslip.periodStart} to {payslip.periodEnd}
                  </p>
                  <p className="text-xs text-stone-500">
                    Net pay £{payslip.net.toFixed(2)}
                  </p>
                </div>
                {payslip.url ? (
                  <a
                    href={payslip.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="shrink-0 text-sm text-stone-900 underline"
                  >
                    Open
                  </a>
                ) : (
                  <span className="shrink-0 text-xs text-stone-500">Unavailable</span>
                )}
              </div>
            ))
          )}
        </div>
      </Card>
    </main>
  );
}
