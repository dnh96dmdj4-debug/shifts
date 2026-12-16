"use client";

import { useActionState } from "react";
import { Button, Input } from "@/components/ui";
import {
  createShiftAction,
  updateShiftAction,
  type ShiftFormState,
} from "@/lib/admin/shift-actions";
import type { ClientItem } from "@/lib/admin/clients";
import type { ShiftDetail } from "@/lib/admin/shifts";
import { formatLondonInput } from "@/lib/time/london";

const initialState: ShiftFormState = {};

export function ShiftForm({
  clients,
  shift,
}: {
  clients: ClientItem[];
  shift?: ShiftDetail;
}) {
  const editing = !!shift;
  const [state, formAction, pending] = useActionState(
    editing ? updateShiftAction : createShiftAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-4">
      {editing ? <input type="hidden" name="shiftId" value={shift.id} /> : null}

      <div className="flex flex-col gap-1.5">
        <label htmlFor="clientId" className="text-sm font-medium text-stone-800">
          Client
        </label>
        <select
          id="clientId"
          name="clientId"
          defaultValue={shift?.clientId ?? ""}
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

      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="Title" name="title" defaultValue={shift?.title} required />
        <Input
          label="Location"
          name="location"
          defaultValue={shift?.location ?? ""}
          hint="Optional. Defaults to the client address."
        />
        <Input
          label="Start"
          name="startLocal"
          type="datetime-local"
          defaultValue={formatLondonInput(shift?.startAt)}
          required
        />
        <Input
          label="End"
          name="endLocal"
          type="datetime-local"
          defaultValue={formatLondonInput(shift?.endAt)}
          required
        />
        <Input
          label="Unpaid break (minutes)"
          name="unpaidBreakMinutes"
          type="number"
          min={0}
          max={1440}
          defaultValue={shift?.unpaidBreakMinutes ?? 0}
          required
        />
        <Input
          label="Pay rate (£ per hour)"
          name="payRate"
          type="number"
          min={0}
          step={0.01}
          defaultValue={shift?.payRate ?? 0}
          required
        />
        <Input
          label="Slots"
          name="slots"
          type="number"
          min={1}
          max={1000}
          defaultValue={shift?.slots ?? 1}
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="bookingMode" className="text-sm font-medium text-stone-800">
            Booking mode
          </label>
          <select
            id="bookingMode"
            name="bookingMode"
            defaultValue={shift?.bookingMode ?? "instant"}
            className="h-11 rounded-md border border-stone-300 bg-white px-3 text-sm"
          >
            <option value="instant">Instant confirmation</option>
            <option value="approval">Admin approval</option>
          </select>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="status" className="text-sm font-medium text-stone-800">
            Status
          </label>
          <select
            id="status"
            name="status"
            defaultValue={shift?.status ?? "draft"}
            className="h-11 rounded-md border border-stone-300 bg-white px-3 text-sm"
          >
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="notes" className="text-sm font-medium text-stone-800">
          Notes
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={4}
          defaultValue={shift?.notes ?? ""}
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
        {pending ? "Saving..." : editing ? "Save shift" : "Create shift"}
      </Button>
    </form>
  );
}
