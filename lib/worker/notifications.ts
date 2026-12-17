import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type WorkerNotification = {
  id: string;
  title: string;
  body: string;
  href: string | null;
  readAt: string | null;
  createdAt: string;
};

export async function getNotifications(
  agencyId: string,
  workerId: string,
): Promise<WorkerNotification[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("notifications")
    .select("id, title, body, href, read_at, created_at")
    .eq("agency_id", agencyId)
    .eq("profile_id", workerId)
    .order("created_at", { ascending: false })
    .limit(50);

  return (data ?? []).map((notification) => ({
    id: notification.id,
    title: notification.title,
    body: notification.body,
    href: notification.href,
    readAt: notification.read_at,
    createdAt: notification.created_at,
  }));
}

export async function getPushSubscriptionCount(
  agencyId: string,
  workerId: string,
): Promise<number> {
  const admin = createAdminClient();
  const { count } = await admin
    .from("push_subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("agency_id", agencyId)
    .eq("profile_id", workerId);

  return count ?? 0;
}
