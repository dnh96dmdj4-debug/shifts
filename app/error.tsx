"use client";

import { useEffect } from "react";
import { Button, Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <Card>
        <CardHeader>
          <CardTitle>Something went wrong</CardTitle>
          <CardDescription>
            We could not load this page. Try again, or sign out and back in if the problem
            continues.
          </CardDescription>
        </CardHeader>
        <Button type="button" onClick={() => retry()}>
          Try again
        </Button>
      </Card>
    </main>
  );
}
