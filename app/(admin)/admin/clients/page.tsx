import { ClientForm } from "@/components/admin/client-form";
import { ClientsTable } from "@/components/admin/clients-table";
import { getAdminContext } from "@/lib/admin/context";
import { getClients } from "@/lib/admin/clients";
import { Card, CardHeader, CardTitle } from "@/components/ui";

export const metadata = { title: "Clients" };
export const instant = false;

export default async function ClientsPage() {
  const ctx = await getAdminContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Admin access required.</main>;
  }

  const clients = await getClients(ctx.agencyId);

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <div className="mb-6 space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Clients</h1>
        <p className="text-sm text-stone-600">
          Manage the sites where your workers are placed.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Add client</CardTitle>
          </CardHeader>
          <ClientForm />
        </Card>

        <ClientsTable clients={clients} />
      </div>
    </main>
  );
}
