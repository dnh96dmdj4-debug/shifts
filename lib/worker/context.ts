import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type WorkerContext = {
  userId: string;
  agencyId: string;
  fullName: string;
};

export async function getWorkerContext(): Promise<WorkerContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("agency_id, role, status, full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || profile.role !== "worker" || profile.status !== "active") {
    return null;
  }

  return {
    userId: user.id,
    agencyId: profile.agency_id,
    fullName: profile.full_name,
  };
}
