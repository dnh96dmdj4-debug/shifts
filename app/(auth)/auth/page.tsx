import Link from "next/link";
import { Button, Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export const metadata = { title: "Sign in" };

export default function AuthHomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-16">
      <div className="space-y-6">
        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
            Sign in
          </h1>
          <p className="text-sm text-stone-600">Choose how you use Rota.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Worker</CardTitle>
              <CardDescription>Shifts, check-in and payslips.</CardDescription>
            </CardHeader>
            <Link href="/agency?role=worker" className="inline-flex">
              <Button>Worker login</Button>
            </Link>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Agency admin</CardTitle>
              <CardDescription>Workers, shifts and timesheets.</CardDescription>
            </CardHeader>
            <Link href="/agency?role=admin" className="inline-flex">
              <Button variant="secondary">Admin login</Button>
            </Link>
          </Card>
        </div>
      </div>
    </main>
  );
}
