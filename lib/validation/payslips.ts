import { z } from "zod";
import { uuidSchema } from "./index";

export const payslipUploadSchema = z
  .object({
    workerId: uuidSchema,
    periodStart: z.string().date(),
    periodEnd: z.string().date(),
    gross: z.coerce.number().min(0).max(1_000_000),
    net: z.coerce.number().min(0).max(1_000_000),
  })
  .refine((data) => data.periodEnd >= data.periodStart, {
    message: "End date must be on or after the start date",
    path: ["periodEnd"],
  });

export const payslipIdSchema = z.object({ payslipId: uuidSchema });

export type PayslipUploadInput = z.infer<typeof payslipUploadSchema>;
