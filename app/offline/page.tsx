import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export const metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <Card>
        <CardHeader>
          <CardTitle>You are offline</CardTitle>
          <CardDescription>
            Rota needs an internet connection to load your account and shift data.
          </CardDescription>
        </CardHeader>
        <p className="text-sm text-stone-600">
          Check your connection, then try again. Any check-in or booking should be done
          when you are back online.
        </p>
      </Card>
    </main>
  );
}
