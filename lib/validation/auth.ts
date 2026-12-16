import { z } from "zod";
import { emailSchema, passwordSchema } from "./index";

export { emailSchema };

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
  agencySlug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Choose a valid agency"),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const newPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const resetRequestSchema = z.object({
  email: emailSchema,
});

export type NewPasswordInput = z.infer<typeof newPasswordSchema>;
