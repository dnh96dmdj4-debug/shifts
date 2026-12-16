"use client";

import { useActionState } from "react";
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { changePasswordAction, type AuthFormState } from "@/lib/auth/actions";

const initialState: AuthFormState = {};

export function PasswordForm({
  title = "Set a new password",
  description = "Choose a password you have not used before.",
}: {
  title?: string;
  description?: string;
}) {
  const [state, formAction, pending] = useActionState(changePasswordAction, initialState);

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>

        <form action={formAction} className="space-y-4">
          <Input
            label="New password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
          <Input
            label="Confirm password"
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />

          {state.error ? (
            <p className="text-sm text-red-700" role="alert">
              {state.error}
            </p>
          ) : null}

          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Saving..." : "Save password"}
          </Button>
        </form>
      </Card>
    </main>
  );
}
