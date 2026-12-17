"use client";

import { useEffect } from "react";
import "./globals.css";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en-GB">
      <body className="min-h-full bg-stone-50 text-stone-900">
        <title>Something went wrong | Rota</title>
        <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-6 py-16">
          <div className="rounded-lg border border-stone-200 bg-white p-6 shadow-sm">
            <h1 className="text-xl font-semibold tracking-tight">Something went wrong</h1>
            <p className="mt-2 text-sm text-stone-600">
              We could not load Rota. Try again in a moment.
            </p>
            <button
              type="button"
              onClick={() => retry()}
              className="mt-5 inline-flex h-10 items-center justify-center rounded-md bg-stone-900 px-4 text-sm font-medium text-white hover:bg-stone-800"
            >
              Try again
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}
