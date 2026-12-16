import { Card, CardHeader, CardTitle } from "@/components/ui";
import { WorkerForm } from "@/components/admin/worker-form";

export const metadata = { title: "Add worker" };

export default function NewWorkerPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Add worker</CardTitle>
        </CardHeader>
        <WorkerForm />
      </Card>
    </main>
  );
}
