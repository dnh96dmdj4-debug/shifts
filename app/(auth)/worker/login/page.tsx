import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export const metadata = { title: "Worker login" };

export default function WorkerLoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Worker login</CardTitle>
          <CardDescription>
            Sign in to see your shifts, check in, and view payslips. Sign-in will be
            connected in a later step.
          </CardDescription>
        </CardHeader>
        <p className="text-sm text-stone-600">Authentication setup is coming next.</p>
      </Card>
    </main>
  );
}
