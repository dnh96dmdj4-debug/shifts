"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { cancelBookingAction, type WorkerActionState } from "@/lib/worker/actions";

const initialState: WorkerActionState = {};

export function CancelBookingButton({ bookingId }: { bookingId: string }) {
  const [state, formAction, pending] = useActionState(cancelBookingAction, initialState);

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="bookingId" value={bookingId} />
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
      <Button type="submit" variant="secondary" className="w-full" disabled={pending}>
        {pending ? "Cancelling..." : "Cancel booking"}
      </Button>
    </form>
  );
}
