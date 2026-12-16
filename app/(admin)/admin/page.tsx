import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export const metadata = { title: "Admin" };

export default function AdminDashboardPage() {
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Admin dashboard</CardTitle>
          <CardDescription>
            Worker, shift, attendance, and timesheet management will appear here.
          </CardDescription>
        </CardHeader>
      </Card>
    </main>
  );
}
