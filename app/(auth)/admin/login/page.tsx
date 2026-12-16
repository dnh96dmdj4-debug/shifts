import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export const metadata = { title: "Admin login" };

export default function AdminLoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Admin login</CardTitle>
          <CardDescription>
            Sign in to manage workers, shifts, attendance, and timesheets.
          </CardDescription>
        </CardHeader>
        <p className="text-sm text-stone-600">Authentication setup is coming next.</p>
      </Card>
    </main>
  );
}
