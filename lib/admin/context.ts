import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/auth/routes";

export type AdminContext = {
  userId: string;
  agencyId: string;
  role: Role;
};

export async function getAdminContext(): Promise<AdminContext | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return null;

  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("agency_id, role, status")
    .eq("id", user.id)
    .maybeSingle();

  if (
    !profile ||
    profile.status !== "active" ||
    !["owner", "admin"].includes(profile.role)
  ) {
    return null;
  }

  return {
    userId: user.id,
    agencyId: profile.agency_id,
    role: profile.role as Role,
  };
}
