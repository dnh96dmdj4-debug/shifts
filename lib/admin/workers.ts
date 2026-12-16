import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";
import { signedPhotoUrl } from "@/lib/storage/worker-photos";

export type WorkerListItem = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  status: string;
  photoUrl: string | null;
};

export async function getWorkers(agencyId: string): Promise<WorkerListItem[]> {
  const admin = createAdminClient();
  const { data: profiles } = await admin
    .from("profiles")
    .select("id, full_name, phone, status, photo_path")
    .eq("agency_id", agencyId)
    .eq("role", "worker")
    .order("full_name", { ascending: true });

  if (!profiles) return [];

  const workers: WorkerListItem[] = [];
  for (const profile of profiles) {
    let email: string | null = null;
    const { data: authUser } = await admin.auth.admin.getUserById(profile.id);
    email = authUser.user?.email ?? null;

    workers.push({
      id: profile.id,
      fullName: profile.full_name,
      email,
      phone: profile.phone,
      status: profile.status,
      photoUrl: profile.photo_path ? await signedPhotoUrl(profile.photo_path) : null,
    });
  }

  return workers;
}

export async function getWorker(agencyId: string, workerId: string) {
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from("profiles")
    .select("id, full_name, phone, status, photo_path, must_change_password")
    .eq("id", workerId)
    .eq("agency_id", agencyId)
    .eq("role", "worker")
    .maybeSingle();

  if (!profile) return null;

  const { data: details } = await admin
    .from("worker_details")
    .select(
      "address, date_of_birth, emergency_contact_name, emergency_contact_phone, notes",
    )
    .eq("profile_id", workerId)
    .maybeSingle();

  const { data: authUser } = await admin.auth.admin.getUserById(workerId);

  return {
    id: profile.id,
    fullName: profile.full_name,
    phone: profile.phone,
    status: profile.status,
    photoPath: profile.photo_path,
    photoUrl: profile.photo_path ? await signedPhotoUrl(profile.photo_path) : null,
    mustChangePassword: profile.must_change_password,
    email: authUser.user?.email ?? "",
    address: details?.address ?? "",
    dateOfBirth: details?.date_of_birth ?? "",
    emergencyContactName: details?.emergency_contact_name ?? "",
    emergencyContactPhone: details?.emergency_contact_phone ?? "",
    notes: details?.notes ?? "",
  };
}
