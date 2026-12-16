import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export const metadata = { title: "Check-in" };

export default function CheckInPage() {
  return (
    <main className="mx-auto w-full max-w-lg px-4 py-6">
      <Card>
        <CardHeader>
          <CardTitle>Check-in</CardTitle>
          <CardDescription>
            Show your QR code to a supervisor when you arrive at a shift.
          </CardDescription>
        </CardHeader>
      </Card>
    </main>
  );
}
