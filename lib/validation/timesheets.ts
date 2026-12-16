import { z } from "zod";
import { uuidSchema } from "./index";

export const timesheetIdSchema = z.object({
  bookingId: uuidSchema,
});

export const timesheetHoursSchema = z.object({
  bookingId: uuidSchema,
  hours: z.coerce.number().min(0, "Hours cannot be negative").max(24),
});

export const timesheetStatusSchema = z.object({
  bookingId: uuidSchema,
  status: z.enum(["pending", "approved"]),
});

export type TimesheetHoursInput = z.infer<typeof timesheetHoursSchema>;
