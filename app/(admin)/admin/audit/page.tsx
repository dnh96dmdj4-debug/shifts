import { Card, Table, TBody, TD, TH, THead, TR } from "@/components/ui";
import { getAuditLog } from "@/lib/admin/audit";
import { getAdminContext } from "@/lib/admin/context";
import { formatLondonDateTime } from "@/lib/time/london";

export const metadata = { title: "Audit log" };
export const instant = false;

export default async function AuditPage() {
  const ctx = await getAdminContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Admin access required.</main>;
  }

  const entries = await getAuditLog(ctx.agencyId);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-6 py-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Audit log
        </h1>
        <p className="text-sm text-stone-600">
          Sensitive changes to attendance, timesheets and payslips are recorded here.
        </p>
      </div>

      <Card className="p-0">
        {entries.length === 0 ? (
          <p className="p-5 text-sm text-stone-500">No audit entries yet.</p>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>When</TH>
                <TH>Action</TH>
                <TH>Table</TH>
                <TH>Record</TH>
                <TH>Actor</TH>
              </TR>
            </THead>
            <TBody>
              {entries.map((entry) => (
                <TR key={entry.id}>
                  <TD>{formatLondonDateTime(entry.createdAt)}</TD>
                  <TD>{entry.action}</TD>
                  <TD>{entry.tableName}</TD>
                  <TD className="font-mono text-xs">{entry.recordId}</TD>
                  <TD className="font-mono text-xs">{entry.actorId ?? "System"}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </main>
  );
}
