"use client";

import { useActionState, useState } from "react";
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { createAgencyAction, type OwnerFormState } from "@/lib/owner/actions";
import { agencySlugFromName } from "@/lib/validation/owner";

const initialState: OwnerFormState = {};

export function CreateAgencyForm() {
  const [state, formAction, pending] = useActionState(createAgencyAction, initialState);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-10">
      <Card>
        <CardHeader>
          <CardTitle>Create an agency</CardTitle>
          <CardDescription>
            Add a new agency and send its first admin a password setup link.
          </CardDescription>
        </CardHeader>

        <form action={formAction} className="space-y-4">
          <Input
            label="Agency name"
            name="name"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setSlug(agencySlugFromName(e.target.value));
            }}
            required
          />
          <Input
            label="Slug"
            name="slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            hint="Used in the agency picker URL"
            required
          />
          <Input label="Timezone" name="timezone" defaultValue="Europe/London" required />
          <Input
            label="Rounding minutes"
            name="roundingMinutes"
            type="number"
            min={0}
            max={1440}
            defaultValue={0}
            required
          />
          <Input label="First admin name" name="adminFullName" required />
          <Input label="First admin email" name="adminEmail" type="email" required />
          <Input
            label="Logo"
            name="logo"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hint="Optional. JPG, PNG or WebP up to 3 MB."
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
            {pending ? "Creating..." : "Create agency"}
          </Button>
        </form>
      </Card>
    </main>
  );
}
