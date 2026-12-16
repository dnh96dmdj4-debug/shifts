"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { bookShiftAction, type WorkerActionState } from "@/lib/worker/actions";

const initialState: WorkerActionState = {};

export function BookingButton({ shiftId }: { shiftId: string }) {
  const [state, formAction, pending] = useActionState(bookShiftAction, initialState);

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="shiftId" value={shiftId} />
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
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Requesting..." : "Book shift"}
      </Button>
    </form>
  );
}
