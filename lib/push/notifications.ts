import "server-only";

import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import { configureWebPush } from "@/lib/push/vapid";

export type NotificationPayload = {
  type: string;
  title: string;
  body: string;
  href?: string | null;
};

export async function notifyWorkers(
  agencyId: string,
  workerIds: string[],
  payload: NotificationPayload,
): Promise<void> {
  const recipients = [...new Set(workerIds)].filter(Boolean);
  if (recipients.length === 0) return;

  const admin = createAdminClient();
  const { error } = await admin.from("notifications").insert(
    recipients.map((workerId) => ({
      agency_id: agencyId,
      profile_id: workerId,
      type: payload.type,
      title: payload.title,
      body: payload.body,
      href: payload.href ?? null,
    })),
  );
  if (error) return;

  const { data: subscriptions } = await admin
    .from("push_subscriptions")
    .select("endpoint, keys")
    .eq("agency_id", agencyId)
    .in("profile_id", recipients);

  if (!subscriptions || subscriptions.length === 0) return;
  if (!configureWebPush()) return;

  const message = JSON.stringify({
    title: payload.title,
    body: payload.body,
    href: payload.href ?? "/shifts",
  });
  const staleEndpoints: string[] = [];

  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: subscription.keys as { p256dh: string; auth: string },
          },
          message,
        );
      } catch (error) {
        const statusCode = (error as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          staleEndpoints.push(subscription.endpoint);
        }
      }
    }),
  );

  if (staleEndpoints.length > 0) {
    await admin
      .from("push_subscriptions")
      .delete()
      .eq("agency_id", agencyId)
      .in("endpoint", staleEndpoints);
  }
}

export async function notifyAllWorkers(
  agencyId: string,
  payload: NotificationPayload,
): Promise<void> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("profiles")
    .select("id")
    .eq("agency_id", agencyId)
    .eq("role", "worker")
    .eq("status", "active");

  await notifyWorkers(
    agencyId,
    (data ?? []).map((worker) => worker.id),
    payload,
  );
}
