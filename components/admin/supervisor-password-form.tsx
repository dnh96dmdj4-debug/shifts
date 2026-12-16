"use client";

import { useActionState } from "react";
import { Button, Input } from "@/components/ui";
import {
  resetSupervisorPasswordAction,
  type AdminFormState,
} from "@/lib/admin/supervisor-actions";

const initialState: AdminFormState = {};

export function SupervisorPasswordForm({ supervisorId }: { supervisorId: string }) {
  const [state, formAction, pending] = useActionState(
    resetSupervisorPasswordAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="supervisorId" value={supervisorId} />
      <Input
        label="New password"
        name="password"
        type="password"
        minLength={8}
        hint="At least 8 characters"
        required
      />
      {state.error ? (
        <p className="text-sm text-red-700" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="text-sm text-emerald-800" role="status">
          {state.success}
        </p>
      ) : null}
      <Button type="submit" variant="secondary" size="sm" disabled={pending}>
        {pending ? "Resetting..." : "Reset password"}
      </Button>
    </form>
  );
}
