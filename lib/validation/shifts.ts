import { z } from "zod";
import { uuidSchema } from "./index";

const shiftFields = z.object({
  clientId: uuidSchema,
  title: z.string().trim().min(2, "Enter a shift title").max(120),
  location: z.string().trim().max(160).optional().or(z.literal("")),
  startLocal: z.string().min(1, "Choose a start time"),
  endLocal: z.string().min(1, "Choose an end time"),
  unpaidBreakMinutes: z.coerce.number().int().min(0).max(1440).default(0),
  payRate: z.coerce.number().min(0).max(1000).default(0),
  slots: z.coerce.number().int().min(1).max(1000).default(1),
  bookingMode: z.enum(["instant", "approval"]).default("instant"),
  status: z.enum(["draft", "published", "cancelled"]).default("draft"),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

function validTimeOrder(data: { startLocal: string; endLocal: string }) {
  return data.endLocal > data.startLocal;
}

const timeOrderRefine = {
  message: "End time must be after start time",
  path: ["endLocal"] as [string],
};

export const createShiftSchema = shiftFields.refine(validTimeOrder, timeOrderRefine);

export const updateShiftSchema = shiftFields
  .extend({ shiftId: uuidSchema })
  .refine(validTimeOrder, timeOrderRefine);

export const shiftIdSchema = z.object({ shiftId: uuidSchema });

export const shiftStatusSchema = z.object({
  shiftId: uuidSchema,
  status: z.enum(["draft", "published", "cancelled"]),
});

export type ShiftInput = z.infer<typeof shiftFields>;
