import { z } from "zod";
import { uuidSchema } from "./index";

export const shiftIdSchema = z.object({ shiftId: uuidSchema });

export const bookingIdSchema = z.object({ bookingId: uuidSchema });

export const availabilityPeriodSchema = z.enum(["morning", "afternoon", "night"]);

export const availabilitySchema = z.object({
  slots: z
    .array(
      z.object({
        weekday: z.number().int().min(1).max(7),
        period: availabilityPeriodSchema,
      }),
    )
    .max(21),
});

export type AvailabilityInput = z.infer<typeof availabilitySchema>;
