"use client";

import { useActionState } from "react";
import { Button, Input } from "@/components/ui";
import { createClientAction, type AdminFormState } from "@/lib/admin/supervisor-actions";

const initialState: AdminFormState = {};

export function ClientForm() {
  const [state, formAction, pending] = useActionState(createClientAction, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <Input label="Client name" name="name" required />
      <Input label="Address" name="address" />
      <div className="flex items-center gap-2 text-sm">
        <input
          id="clientActive"
          name="active"
          type="checkbox"
          value="true"
          defaultChecked
        />
        <label htmlFor="clientActive">Active</label>
      </div>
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
      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Add client"}
      </Button>
    </form>
  );
}
