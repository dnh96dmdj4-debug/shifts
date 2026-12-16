import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export type ClientItem = {
  id: string;
  name: string;
  address: string | null;
  active: boolean;
};

export async function getClients(agencyId: string): Promise<ClientItem[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("clients")
    .select("id, name, address, active")
    .eq("agency_id", agencyId)
    .order("name", { ascending: true });

  return data ?? [];
}

export type SupervisorItem = {
  id: string;
  fullName: string;
  email: string | null;
  status: string;
  clientName: string | null;
};

export async function getSupervisors(agencyId: string): Promise<SupervisorItem[]> {
  const admin = createAdminClient();
  const { data: profiles } = await admin
    .from("profiles")
    .select("id, full_name, status, client_id")
    .eq("agency_id", agencyId)
    .eq("role", "supervisor")
    .order("full_name", { ascending: true });

  if (!profiles) return [];

  const clients = await getClients(agencyId);
  const clientNames = new Map(clients.map((client) => [client.id, client.name]));

  const supervisors: SupervisorItem[] = [];
  for (const profile of profiles) {
    const { data: authUser } = await admin.auth.admin.getUserById(profile.id);
    supervisors.push({
      id: profile.id,
      fullName: profile.full_name,
      email: authUser.user?.email ?? null,
      status: profile.status,
      clientName: profile.client_id ? (clientNames.get(profile.client_id) ?? null) : null,
    });
  }

  return supervisors;
}
