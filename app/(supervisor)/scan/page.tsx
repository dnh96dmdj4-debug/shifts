import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export const metadata = { title: "Scan check-in" };

export default function ScanPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Scan check-in</CardTitle>
          <CardDescription>
            Scan a worker QR code to confirm their arrival or finish time.
          </CardDescription>
        </CardHeader>
        <p className="text-sm text-stone-600">
          QR scanning will be connected in a later step.
        </p>
      </Card>
    </main>
  );
}
