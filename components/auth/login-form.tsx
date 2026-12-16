"use client";

import Link from "next/link";
import { useActionState, useSyncExternalStore } from "react";
import { signInAction, type AuthFormState } from "@/lib/auth/actions";
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";

const initialState: AuthFormState = {};

function subscribeToStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function getAgencySlug() {
  return localStorage.getItem("rota_agency_slug") ?? "";
}

function getAgencyName() {
  return localStorage.getItem("rota_agency_name") ?? "Choose agency";
}

function getServerAgencySlug() {
  return "";
}

function getServerAgencyName() {
  return "Choose agency";
}

export function LoginForm({ role }: { role: "worker" | "admin" | "supervisor" }) {
  const [state, formAction, pending] = useActionState(signInAction, initialState);
  const agencySlug = useSyncExternalStore(
    subscribeToStorage,
    getAgencySlug,
    getServerAgencySlug,
  );
  const agency = useSyncExternalStore(
    subscribeToStorage,
    getAgencyName,
    getServerAgencyName,
  );

  const title =
    role === "worker"
      ? "Worker login"
      : role === "supervisor"
        ? "Supervisor login"
        : "Admin login";

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            Sign in with the email and password from your agency.
          </CardDescription>
        </CardHeader>

        <form action={formAction} className="space-y-4">
          <input type="hidden" name="agencySlug" value={agencySlug} />

          <div className="flex items-center justify-between rounded-md border border-stone-200 bg-stone-50 px-3 py-2 text-sm">
            <span className="text-stone-600">Agency</span>
            <span className="font-medium text-stone-900">{agency}</span>
          </div>
          <Link
            href={`/agency?role=${role}`}
            className="inline-block text-sm font-medium text-stone-800 underline"
          >
            Change agency
          </Link>

          <Input label="Email" name="email" type="email" autoComplete="email" required />
          <Input
            label="Password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />

          {state.error ? (
            <p className="text-sm text-red-700" role="alert">
              {state.error}
            </p>
          ) : null}

          <Button type="submit" className="w-full" disabled={pending || !agencySlug}>
            {pending ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <div className="mt-5 flex justify-between text-sm text-stone-600">
          <Link href="/forgot-password" className="underline">
            Forgot password?
          </Link>
          <Link href="/" className="underline">
            Back
          </Link>
        </div>
      </Card>
    </main>
  );
}
