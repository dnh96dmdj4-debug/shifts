import { getAdminContext } from "@/lib/admin/context";
import { getClients, getSupervisors } from "@/lib/admin/clients";
import { SupervisorForm } from "@/components/admin/supervisor-form";
import { SupervisorsTable } from "@/components/admin/supervisors-table";
import { Card, CardHeader, CardTitle } from "@/components/ui";

export const metadata = { title: "Supervisors" };
export const instant = false;

export default async function SupervisorsPage() {
  const ctx = await getAdminContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Admin access required.</main>;
  }

  const [allClients, supervisors] = await Promise.all([
    getClients(ctx.agencyId),
    getSupervisors(ctx.agencyId),
  ]);
  const clients = allClients.filter((client) => client.active);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <div className="mb-6 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Supervisors
        </h1>
        <p className="text-sm text-stone-600">
          Supervisors sign workers in at a single client site. They cannot see other
          agency data.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Add supervisor</CardTitle>
          </CardHeader>
          <SupervisorForm clients={clients} />
        </Card>

        <SupervisorsTable supervisors={supervisors} />
      </div>
    </main>
  );
}
