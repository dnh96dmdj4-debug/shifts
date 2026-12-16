"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui";
import { setAvailabilityAction, type WorkerActionState } from "@/lib/worker/actions";
import type { AvailabilitySlot } from "@/lib/worker/availability";

const initialState: WorkerActionState = {};

const days = [
  { weekday: 1, label: "Monday" },
  { weekday: 2, label: "Tuesday" },
  { weekday: 3, label: "Wednesday" },
  { weekday: 4, label: "Thursday" },
  { weekday: 5, label: "Friday" },
  { weekday: 6, label: "Saturday" },
  { weekday: 7, label: "Sunday" },
];

const periods = [
  { id: "morning", label: "Morning" },
  { id: "afternoon", label: "Afternoon" },
  { id: "night", label: "Night" },
] as const;

export function AvailabilityForm({ initial }: { initial: AvailabilitySlot[] }) {
  const [state, formAction, pending] = useActionState(
    setAvailabilityAction,
    initialState,
  );
  const [selected, setSelected] = useState(
    () => new Set(initial.map((slot) => `${slot.weekday}-${slot.period}`)),
  );

  const slots = days.flatMap((day) =>
    periods.map((period) => ({
      weekday: day.weekday,
      period: period.id,
      key: `${day.weekday}-${period.id}`,
    })),
  );

  function toggle(key: string) {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <form action={formAction} className="space-y-5">
      <input
        type="hidden"
        name="slots"
        value={JSON.stringify(
          slots
            .filter((slot) => selected.has(slot.key))
            .map(({ weekday, period }) => ({ weekday, period })),
        )}
      />

      <div className="space-y-4">
        {days.map((day) => (
          <div key={day.weekday} className="rounded-md border border-stone-200 p-3">
            <p className="mb-2 text-sm font-medium text-stone-800">{day.label}</p>
            <div className="flex flex-wrap gap-4">
              {periods.map((period) => {
                const key = `${day.weekday}-${period.id}`;
                return (
                  <label key={key} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={selected.has(key)}
                      onChange={() => toggle(key)}
                      className="h-4 w-4 rounded border-stone-300"
                    />
                    {period.label}
                  </label>
                );
              })}
            </div>
          </div>
        ))}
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

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Saving..." : "Save availability"}
      </Button>
    </form>
  );
}
