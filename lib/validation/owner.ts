import { z } from "zod";
import { emailSchema } from "./auth";

export const createAgencySchema = z.object({
  name: z.string().trim().min(2, "Enter the agency name").max(120),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens"),
  timezone: z.string().trim().min(1).max(64).default("Europe/London"),
  roundingMinutes: z.coerce.number().int().min(0).max(1440).default(0),
  adminEmail: emailSchema,
  adminFullName: z.string().trim().min(2, "Enter the admin name").max(120),
});

export type CreateAgencyInput = z.infer<typeof createAgencySchema>;

export function agencySlugFromName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}
