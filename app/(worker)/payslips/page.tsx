import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export const metadata = { title: "Payslips" };

export default function PayslipsPage() {
  return (
    <main className="mx-auto w-full max-w-lg px-4 py-6">
      <Card>
        <CardHeader>
          <CardTitle>Payslips</CardTitle>
          <CardDescription>Your payslips will appear here.</CardDescription>
        </CardHeader>
      </Card>
    </main>
  );
}
