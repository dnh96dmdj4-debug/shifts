"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getWorkerContext } from "@/lib/worker/context";
import { createAdminClient } from "@/lib/supabase/admin";
import { uuidSchema } from "@/lib/validation/index";

const notificationIdSchema = z.object({ notificationId: uuidSchema });

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const ctx = await getWorkerContext();
  if (!ctx) return;

  const parsed = notificationIdSchema.safeParse({
    notificationId: formData.get("notificationId"),
  });
  if (!parsed.success) return;

  const admin = createAdminClient();
  await admin
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", parsed.data.notificationId)
    .eq("agency_id", ctx.agencyId)
    .eq("profile_id", ctx.userId);

  revalidatePath("/profile");
}
