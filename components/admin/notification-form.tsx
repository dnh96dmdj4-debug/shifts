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
import {
  sendNotificationAction,
  type NotificationFormState,
} from "@/lib/admin/notification-actions";

const initialState: NotificationFormState = {};

export function NotificationForm() {
  const [state, formAction, pending] = useActionState(
    sendNotificationAction,
    initialState,
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Send a notification</CardTitle>
        <CardDescription>
          This appears in every active worker&apos;s inbox and is sent to subscribed
          devices.
        </CardDescription>
      </CardHeader>

      <form action={formAction} className="space-y-4">
        <Input label="Title" name="title" maxLength={80} required />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="body" className="text-sm font-medium text-stone-800">
            Message
          </label>
          <textarea
            id="body"
            name="body"
            rows={3}
            maxLength={240}
            required
            className="w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-1"
          />
        </div>
        <Input
          label="Link (optional)"
          name="href"
          placeholder="/shifts"
          hint="Use a path inside Rota, starting with a slash."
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

        <Button type="submit" disabled={pending}>
          {pending ? "Sending..." : "Send notification"}
        </Button>
      </form>
    </Card>
  );
}
