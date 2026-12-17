"use server";

import { revalidatePath } from "next/cache";
import { getAdminContext } from "@/lib/admin/context";
import { notifyAllWorkers } from "@/lib/push/notifications";
import { notificationInputSchema } from "@/lib/validation/push";

export type NotificationFormState = { error?: string; success?: string };

export async function sendNotificationAction(
  _prev: NotificationFormState,
  formData: FormData,
): Promise<NotificationFormState> {
  const ctx = await getAdminContext();
  if (!ctx) return { error: "Admin access required" };

  const parsed = notificationInputSchema.safeParse({
    title: formData.get("title"),
    body: formData.get("body"),
    href: formData.get("href"),
  });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the notification details",
    };
  }

  await notifyAllWorkers(ctx.agencyId, {
    type: "message",
    title: parsed.data.title,
    body: parsed.data.body,
    href: parsed.data.href,
  });

  revalidatePath("/admin/notifications");
  return { success: "Notification sent to active workers." };
}
