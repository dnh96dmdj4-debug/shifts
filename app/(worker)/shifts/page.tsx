import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export const metadata = { title: "My shifts" };

export default function WorkerShiftsPage() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <Card>
        <CardHeader>
          <CardTitle>My shifts</CardTitle>
          <CardDescription>
            Your upcoming and available shifts will appear here.
          </CardDescription>
        </CardHeader>
      </Card>
    </main>
  );
}
