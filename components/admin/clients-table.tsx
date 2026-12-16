import { setClientActiveAction } from "@/lib/admin/supervisor-actions";
import { Button, Card, Table, TBody, TD, TH, THead, TR, Tag } from "@/components/ui";
import type { ClientItem } from "@/lib/admin/clients";

export function ClientsTable({ clients }: { clients: ClientItem[] }) {
  return (
    <Card className="p-0">
      {clients.length === 0 ? (
        <p className="p-5 text-sm text-stone-500">No clients yet.</p>
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Name</TH>
              <TH>Address</TH>
              <TH>Status</TH>
              <TH aria-label="Actions" />
            </TR>
          </THead>
          <TBody>
            {clients.map((client) => (
              <TR key={client.id}>
                <TD className="font-medium">{client.name}</TD>
                <TD>{client.address ?? "—"}</TD>
                <TD>
                  <Tag tone={client.active ? "success" : "neutral"}>
                    {client.active ? "active" : "inactive"}
                  </Tag>
                </TD>
                <TD>
                  <form action={setClientActiveAction}>
                    <input type="hidden" name="clientId" value={client.id} />
                    <input
                      type="hidden"
                      name="active"
                      value={client.active ? "false" : "true"}
                    />
                    <Button type="submit" variant="ghost" size="sm">
                      {client.active ? "Deactivate" : "Activate"}
                    </Button>
                  </form>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
    </Card>
  );
}
