import { SupervisorPasswordForm } from "@/components/admin/supervisor-password-form";
import { setSupervisorStatusAction } from "@/lib/admin/supervisor-actions";
import { Button, Card, Table, TBody, TD, TH, THead, TR, Tag } from "@/components/ui";
import type { SupervisorItem } from "@/lib/admin/clients";

export function SupervisorsTable({ supervisors }: { supervisors: SupervisorItem[] }) {
  return (
    <Card className="p-0">
      {supervisors.length === 0 ? (
        <p className="p-5 text-sm text-stone-500">No supervisors yet.</p>
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Supervisor</TH>
              <TH>Email</TH>
              <TH>Client</TH>
              <TH>Status</TH>
              <TH aria-label="Actions" />
            </TR>
          </THead>
          <TBody>
            {supervisors.map((supervisor) => (
              <TR key={supervisor.id}>
                <TD className="font-medium">{supervisor.fullName}</TD>
                <TD>{supervisor.email ?? "—"}</TD>
                <TD>{supervisor.clientName ?? "—"}</TD>
                <TD>
                  <Tag
                    tone={
                      supervisor.status === "active"
                        ? "success"
                        : supervisor.status === "suspended"
                          ? "danger"
                          : "warning"
                    }
                  >
                    {supervisor.status}
                  </Tag>
                </TD>
                <TD>
                  <div className="flex flex-col items-end gap-3">
                    <form action={setSupervisorStatusAction}>
                      <input type="hidden" name="supervisorId" value={supervisor.id} />
                      <input
                        type="hidden"
                        name="status"
                        value={supervisor.status === "suspended" ? "active" : "suspended"}
                      />
                      <Button type="submit" variant="ghost" size="sm">
                        {supervisor.status === "suspended" ? "Reactivate" : "Suspend"}
                      </Button>
                    </form>
                    <SupervisorPasswordForm supervisorId={supervisor.id} />
                  </div>
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      )}
    </Card>
  );
}
