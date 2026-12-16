import Link from "next/link";
import { Button } from "@/components/ui";
import { WorkerImportForm } from "@/components/admin/worker-import-form";

export const metadata = { title: "Import workers" };

export default function ImportWorkersPage() {
  return (
    <main className="mx-auto w-full max-w-4xl space-y-5 px-6 py-10">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Import workers
          </h1>
          <p className="text-sm text-stone-600">Preview before sending invitations.</p>
        </div>
        <Link href="/admin/workers">
          <Button variant="secondary">Back</Button>
        </Link>
      </div>
      <WorkerImportForm />
    </main>
  );
}
