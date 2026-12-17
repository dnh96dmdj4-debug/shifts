import { z } from "zod";
import { uuidSchema } from "./index";

export const bookingDecisionSchema = z.object({
  bookingId: uuidSchema,
  decision: z.enum(["confirmed", "declined"]),
});

export type BookingDecisionInput = z.infer<typeof bookingDecisionSchema>;
