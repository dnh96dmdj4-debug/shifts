import { ScanForm } from "@/components/supervisor/scan-form";
import { getSupervisorContext } from "@/lib/supervisor/context";

export const metadata = { title: "Scan check-in" };
export const instant = false;

export default async function ScanPage() {
  const ctx = await getSupervisorContext();
  if (!ctx) {
    return (
      <main className="p-6 text-sm text-stone-600">Supervisor access required.</main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-md space-y-5 px-6 py-8">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Scan check-in
        </h1>
        <p className="text-sm text-stone-600">Signed in as {ctx.fullName}.</p>
      </div>
      <ScanForm />
    </main>
  );
}
