import { z } from "zod";
import { emailSchema, passwordSchema, uuidSchema } from "./index";

export const createClientSchema = z.object({
  name: z.string().trim().min(2, "Enter the client name").max(120),
  address: z.string().trim().max(240).optional().or(z.literal("")),
  active: z.boolean().default(true),
});

export const clientIdSchema = z.object({ clientId: uuidSchema });

export const createSupervisorSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the supervisor name").max(120),
  email: emailSchema,
  password: passwordSchema,
  clientId: uuidSchema,
});

export const supervisorIdSchema = z.object({ supervisorId: uuidSchema });

export const resetSupervisorPasswordSchema = z.object({
  supervisorId: uuidSchema,
  password: passwordSchema,
});

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type CreateSupervisorInput = z.infer<typeof createSupervisorSchema>;
