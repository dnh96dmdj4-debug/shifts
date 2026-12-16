import Link from "next/link";
import { Button, Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-6 py-16">
      <div className="mb-10 space-y-3">
        <p className="text-sm font-medium tracking-wide text-stone-500">Rota</p>
        <h1 className="text-3xl font-semibold tracking-tight text-stone-900 sm:text-4xl">
          Shifts, check-ins, and timesheets in one place.
        </h1>
        <p className="max-w-2xl text-base text-stone-600">
          A simple platform for UK staffing agencies. Workers see shifts and payslips.
          Supervisors confirm attendance. Admins manage the day.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Workers</CardTitle>
            <CardDescription>
              View shifts, confirm availability, check in, and see payslips.
            </CardDescription>
          </CardHeader>
          <Link href="/worker/login" className="inline-flex">
            <Button>Worker login</Button>
          </Link>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Agency admins</CardTitle>
            <CardDescription>
              Manage workers, shifts, attendance, timesheets, and payslips.
            </CardDescription>
          </CardHeader>
          <Link href="/admin/login" className="inline-flex">
            <Button variant="secondary">Admin login</Button>
          </Link>
        </Card>
      </div>

      <p className="mt-10 text-sm text-stone-500">
        Supervisors use the scan link provided by your agency.
      </p>
    </main>
  );
}
