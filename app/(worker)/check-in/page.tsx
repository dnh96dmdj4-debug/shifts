import { QrCode } from "@/components/worker/qr-code";

export const metadata = { title: "Check-in" };

export default function CheckInPage() {
  return (
    <main className="mx-auto w-full max-w-lg space-y-5 px-4 py-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Check-in</h1>
        <p className="text-sm text-stone-600">
          Show your code when you arrive and finish a shift.
        </p>
      </div>
      <QrCode />
    </main>
  );
}
