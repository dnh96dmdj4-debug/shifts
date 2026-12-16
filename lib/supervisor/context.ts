import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type SupervisorContext = {
  userId: string;
  agencyId: string;
  clientId: string;
  fullName: string;
};

export async function getSupervisorContext(): Promise<SupervisorContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("agency_id, role, status, full_name, client_id")
    .eq("id", user.id)
    .maybeSingle();

  if (
    !profile ||
    profile.role !== "supervisor" ||
    profile.status !== "active" ||
    !profile.client_id
  ) {
    return null;
  }

  return {
    userId: user.id,
    agencyId: profile.agency_id,
    clientId: profile.client_id,
    fullName: profile.full_name,
  };
}
