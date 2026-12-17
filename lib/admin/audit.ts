import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type AuditEntry = {
  id: string;
  createdAt: string;
  actorId: string | null;
  action: string;
  tableName: string;
  recordId: string;
};

export async function getAuditLog(agencyId: string): Promise<AuditEntry[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("audit_log")
    .select("id, created_at, actor_id, action, table_name, record_id")
    .eq("agency_id", agencyId)
    .order("created_at", { ascending: false })
    .limit(100);

  return (data ?? []).map((row) => ({
    id: row.id,
    createdAt: row.created_at,
    actorId: row.actor_id,
    action: row.action,
    tableName: row.table_name,
    recordId: row.record_id,
  }));
}
