"use client";

import { useActionState } from "react";
import { Button, Input } from "@/components/ui";
import {
  createSupervisorAction,
  type AdminFormState,
} from "@/lib/admin/supervisor-actions";
import type { ClientItem } from "@/lib/admin/clients";

const initialState: AdminFormState = {};

export function SupervisorForm({ clients }: { clients: ClientItem[] }) {
  const [state, formAction, pending] = useActionState(
    createSupervisorAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <Input label="Full name" name="fullName" required />
      <Input label="Email" name="email" type="email" required />
      <Input
        label="PIN or password"
        name="password"
        type="password"
        minLength={8}
        hint="At least 8 characters"
        required
      />
      <div className="flex flex-col gap-1.5">
        <label htmlFor="clientId" className="text-sm font-medium text-stone-800">
          Client
        </label>
        <select
          id="clientId"
          name="clientId"
          className="h-11 rounded-md border border-stone-300 bg-white px-3 text-sm"
          required
        >
          <option value="">Choose a client</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {client.name}
            </option>
          ))}
        </select>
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
        {pending ? "Saving..." : "Add supervisor"}
      </Button>
    </form>
  );
}
