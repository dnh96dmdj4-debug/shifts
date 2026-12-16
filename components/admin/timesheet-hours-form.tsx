"use client";

import { useActionState } from "react";
import { Button, Input } from "@/components/ui";
import {
  updateTimesheetAction,
  type TimesheetFormState,
} from "@/lib/admin/timesheet-actions";

const initialState: TimesheetFormState = {};

export function TimesheetHoursForm({
  bookingId,
  hours,
}: {
  bookingId: string;
  hours: number;
}) {
  const [state, formAction, pending] = useActionState(
    updateTimesheetAction,
    initialState,
  );

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="bookingId" value={bookingId} />
      <Input
        label="Hours"
        name="hours"
        type="number"
        min={0}
        max={24}
        step={0.01}
        defaultValue={hours}
        className="h-9 w-20"
      />
      <Button type="submit" variant="ghost" size="sm" disabled={pending}>
        {pending ? "Saving..." : "Save"}
      </Button>
      {state.error ? (
        <span className="text-xs text-red-700" role="alert">
          {state.error}
        </span>
      ) : null}
      {state.success ? (
        <span className="text-xs text-emerald-800" role="status">
          {state.success}
        </span>
      ) : null}
    </form>
  );
}
