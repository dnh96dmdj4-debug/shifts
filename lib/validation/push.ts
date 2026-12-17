import { z } from "zod";

export const pushSubscriptionSchema = z.object({
  endpoint: z.string().trim().url().max(2048),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export const unsubscribeSchema = z.object({
  endpoint: z.string().trim().url().max(2048),
});

export const notificationInputSchema = z.object({
  title: z.string().trim().min(1, "Enter a title").max(80),
  body: z.string().trim().min(1, "Enter a message").max(240),
  href: z
    .string()
    .trim()
    .regex(/^\/[A-Za-z0-9_\-/?=&.%#]*$/, "Use a link inside Rota")
    .optional()
    .transform((value) => value || null),
});

export type NotificationInput = z.infer<typeof notificationInputSchema>;
