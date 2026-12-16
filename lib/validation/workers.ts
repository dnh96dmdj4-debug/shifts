import { z } from "zod";
import { emailSchema, uuidSchema } from "./index";

export const createWorkerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter the worker name").max(120),
  email: emailSchema,
  phone: z.string().trim().max(40).optional().or(z.literal("")),
  address: z.string().trim().max(240).optional().or(z.literal("")),
  dateOfBirth: z.string().date().optional().or(z.literal("")),
  emergencyContactName: z.string().trim().max(120).optional().or(z.literal("")),
  emergencyContactPhone: z.string().trim().max(40).optional().or(z.literal("")),
  notes: z.string().trim().max(2000).optional().or(z.literal("")),
});

export const updateWorkerSchema = createWorkerSchema.extend({
  workerId: uuidSchema,
});

export const workerStatusSchema = z.object({
  workerId: uuidSchema,
  status: z.enum(["active", "suspended"]),
});

export const workerIdSchema = z.object({ workerId: uuidSchema });

export const importedWorkerSchema = z.object({
  fullName: z.string().trim().min(2),
  email: emailSchema,
  phone: z.string().trim().max(40).optional().or(z.literal("")),
});

export type CreateWorkerInput = z.infer<typeof createWorkerSchema>;
export type ImportedWorker = z.infer<typeof importedWorkerSchema>;
