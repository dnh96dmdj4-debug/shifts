import { PayslipUploadForm } from "@/components/admin/payslip-upload-form";
import { PayslipsTable } from "@/components/admin/payslips-table";
import { getAdminContext } from "@/lib/admin/context";
import { getPayslipWorkers, getPayslips } from "@/lib/admin/payslips";

export const metadata = { title: "Payslips" };
export const instant = false;

export default async function PayslipsPage() {
  const ctx = await getAdminContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Admin access required.</main>;
  }

  const [workers, payslips] = await Promise.all([
    getPayslipWorkers(ctx.agencyId),
    getPayslips(ctx.agencyId),
  ]);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-6 py-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Payslips</h1>
        <p className="text-sm text-stone-600">
          Upload private payslips and manage the files workers can open.
        </p>
      </div>

      <PayslipUploadForm workers={workers} />
      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">Uploaded payslips</h2>
        <PayslipsTable payslips={payslips} />
      </section>
    </main>
  );
}
