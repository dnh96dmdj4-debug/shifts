"use client";

import { useActionState } from "react";
import { Button, Input } from "@/components/ui";
import { uploadWorkerPhotoAction, type WorkerFormState } from "@/lib/workers/actions";

const initialState: WorkerFormState = {};

export function WorkerPhotoForm({ workerId }: { workerId: string }) {
  const [state, formAction, pending] = useActionState(
    uploadWorkerPhotoAction,
    initialState,
  );

  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="workerId" value={workerId} />
      <Input
        label="Worker photo"
        name="photo"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hint="JPG, PNG or WebP up to 3 MB."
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
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Uploading..." : "Upload photo"}
      </Button>
    </form>
  );
}
