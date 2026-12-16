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
import { uploadPayslipAction, type PayslipFormState } from "@/lib/admin/payslip-actions";
import type { PayslipWorker } from "@/lib/admin/payslips";

const initialState: PayslipFormState = {};

export function PayslipUploadForm({ workers }: { workers: PayslipWorker[] }) {
  const [state, formAction, pending] = useActionState(uploadPayslipAction, initialState);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Upload a payslip</CardTitle>
        <CardDescription>
          PDF files only, up to 5 MB. Workers can open their own payslips with a signed
          link.
        </CardDescription>
      </CardHeader>

      <form action={formAction} encType="multipart/form-data" className="space-y-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="workerId" className="text-sm font-medium text-stone-800">
            Worker
          </label>
          <select
            id="workerId"
            name="workerId"
            required
            className="h-11 w-full rounded-md border border-stone-300 bg-white px-3 text-sm text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-1"
          >
            <option value="">Choose a worker</option>
            {workers.map((worker) => (
              <option key={worker.id} value={worker.id}>
                {worker.fullName}
              </option>
            ))}
          </select>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input label="Period start" name="periodStart" type="date" required />
          <Input label="Period end" name="periodEnd" type="date" required />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Gross pay"
            name="gross"
            type="number"
            min={0}
            step={0.01}
            required
          />
          <Input label="Net pay" name="net" type="number" min={0} step={0.01} required />
        </div>

        <Input
          label="Payslip PDF"
          name="file"
          type="file"
          accept="application/pdf,.pdf"
          required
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

        <Button type="submit" disabled={pending || workers.length === 0}>
          {pending ? "Uploading..." : "Upload payslip"}
        </Button>
      </form>
    </Card>
  );
}
