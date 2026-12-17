import Link from "next/link";
import { Button, Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Page not found</CardTitle>
          <CardDescription>
            The page you asked for is not available. Check the link or return to Rota.
          </CardDescription>
        </CardHeader>
        <Link href="/" className="inline-flex">
          <Button>Go to Rota</Button>
        </Link>
      </Card>
    </main>
  );
}
