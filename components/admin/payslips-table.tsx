import { deletePayslipAction } from "@/lib/admin/payslip-actions";
import type { PayslipItem } from "@/lib/admin/payslips";
import { Button, Card, Table, TBody, TD, TH, THead, TR } from "@/components/ui";

export function PayslipsTable({ payslips }: { payslips: PayslipItem[] }) {
  return (
    <Card className="p-0">
      {payslips.length === 0 ? (
        <p className="p-5 text-sm text-stone-500">No payslips uploaded yet.</p>
      ) : (
        <Table>
          <THead>
            <TR>
              <TH>Worker</TH>
              <TH>Period</TH>
              <TH>Gross</TH>
              <TH>Net</TH>
              <TH>File</TH>
              <TH aria-label="Actions" />
            </TR>
          </THead>
          <TBody>
            {payslips.map((payslip) => (
              <TR key={payslip.id}>
                <TD>
                  <span className="font-medium">{payslip.workerName ?? "—"}</span>
                </TD>
                <TD>
                  {payslip.periodStart} to {payslip.periodEnd}
                </TD>
                <TD>£{payslip.gross.toFixed(2)}</TD>
                <TD>£{payslip.net.toFixed(2)}</TD>
                <TD>
                  {payslip.url ? (
                    <a
                      href={payslip.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-stone-900 underline"
                    >
                      Open
                    </a>
                  ) : (
                    <span className="text-stone-500">Unavailable</span>
                  )}
                </TD>
                <TD>
                  <form action={deletePayslipAction}>
                    <input type="hidden" name="payslipId" value={payslip.id} />
                    <Button type="submit" variant="ghost" size="sm">
                      Delete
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
