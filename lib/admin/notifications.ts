import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type AdminNotification = {
  id: string;
  workerName: string | null;
  type: string;
  title: string;
  body: string;
  href: string | null;
  createdAt: string;
};

export async function getRecentNotifications(
  agencyId: string,
): Promise<AdminNotification[]> {
  const admin = createAdminClient();
  const [notificationResult, profileResult] = await Promise.all([
    admin
      .from("notifications")
      .select("id, profile_id, type, title, body, href, created_at")
      .eq("agency_id", agencyId)
      .order("created_at", { ascending: false })
      .limit(50),
    admin.from("profiles").select("id, full_name").eq("agency_id", agencyId),
  ]);

  const names = new Map(
    (profileResult.data ?? []).map((profile) => [profile.id, profile.full_name]),
  );

  return (notificationResult.data ?? []).map((notification) => ({
    id: notification.id,
    workerName: names.get(notification.profile_id) ?? null,
    type: notification.type,
    title: notification.title,
    body: notification.body,
    href: notification.href,
    createdAt: notification.created_at,
  }));
}
