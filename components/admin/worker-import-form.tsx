"use client";

import { useActionState, useMemo, useState } from "react";
import { Button, Card, Table, TBody, TD, TH, THead, TR } from "@/components/ui";
import { parseWorkerCsv } from "@/lib/csv/parse";
import { importWorkersAction, type WorkerFormState } from "@/lib/workers/actions";

const initialState: WorkerFormState = {};

export function WorkerImportForm() {
  const [state, formAction, pending] = useActionState(importWorkersAction, initialState);
  const [text, setText] = useState("");
  const parsed = useMemo(() => parseWorkerCsv(text), [text]);

  return (
    <div className="space-y-5">
      <Card>
        <form action={formAction} className="space-y-4">
          <input type="hidden" name="workers" value={JSON.stringify(parsed.workers)} />
          <div className="flex flex-col gap-1.5">
            <label htmlFor="workerCsv" className="text-sm font-medium text-stone-800">
              Paste CSV
            </label>
            <textarea
              id="workerCsv"
              rows={10}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="name,email,phone"
              className="rounded-md border border-stone-300 bg-white px-3 py-2 font-mono text-sm"
            />
            <p className="text-sm text-stone-500">
              Columns: name, email, phone. Up to 100 workers.
            </p>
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

          <Button type="submit" disabled={pending || parsed.workers.length === 0}>
            {pending ? "Importing..." : `Import ${parsed.workers.length} workers`}
          </Button>
        </form>
      </Card>

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-stone-900">Preview</h2>
        {parsed.errors.length > 0 ? (
          <ul className="mb-4 space-y-1 text-sm text-red-700" role="alert">
            {parsed.errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        ) : null}

        {parsed.workers.length === 0 ? (
          <p className="text-sm text-stone-500">No valid rows to preview yet.</p>
        ) : (
          <Table>
            <THead>
              <TR>
                <TH>Name</TH>
                <TH>Email</TH>
                <TH>Phone</TH>
              </TR>
            </THead>
            <TBody>
              {parsed.workers.map((worker) => (
                <TR key={worker.email}>
                  <TD>{worker.fullName}</TD>
                  <TD>{worker.email}</TD>
                  <TD>{worker.phone || "—"}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
