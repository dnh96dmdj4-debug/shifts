"use client";

import { useActionState } from "react";
import { Button, Input } from "@/components/ui";
import {
  createWorkerAction,
  updateWorkerAction,
  type WorkerFormState,
} from "@/lib/workers/actions";

const initialState: WorkerFormState = {};

type WorkerInitial = {
  id?: string;
  fullName?: string;
  email?: string;
  phone?: string | null;
  address?: string | null;
  dateOfBirth?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  notes?: string | null;
};

export function WorkerForm({ initial }: { initial?: WorkerInitial }) {
  const editing = !!initial?.id;
  const [state, formAction, pending] = useActionState(
    editing ? updateWorkerAction : createWorkerAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      {editing ? <input type="hidden" name="workerId" value={initial.id} /> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Full name"
          name="fullName"
          defaultValue={initial?.fullName}
          required
        />
        <Input
          label="Email"
          name="email"
          type="email"
          defaultValue={initial?.email}
          disabled={editing}
          required
        />
        <Input label="Phone" name="phone" defaultValue={initial?.phone ?? ""} />
        <Input
          label="Date of birth"
          name="dateOfBirth"
          type="date"
          defaultValue={initial?.dateOfBirth ?? ""}
        />
      </div>

      <Input label="Address" name="address" defaultValue={initial?.address ?? ""} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Emergency contact name"
          name="emergencyContactName"
          defaultValue={initial?.emergencyContactName ?? ""}
        />
        <Input
          label="Emergency contact phone"
          name="emergencyContactPhone"
          defaultValue={initial?.emergencyContactPhone ?? ""}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="notes" className="text-sm font-medium text-stone-800">
          Notes
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={4}
          defaultValue={initial?.notes ?? ""}
          className="rounded-md border border-stone-300 bg-white px-3 py-2 text-sm"
        />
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
        {pending ? "Saving..." : editing ? "Save worker" : "Add worker"}
      </Button>
    </form>
  );
}
