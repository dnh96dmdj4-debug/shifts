import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

export const MAX_PHOTO_BYTES = 3 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function workerPhotoPath(agencyId: string, workerId: string): string {
  return `${agencyId}/${workerId}/photo`;
}

export async function uploadWorkerPhoto(
  agencyId: string,
  workerId: string,
  file: File,
): Promise<string> {
  if (!ALLOWED_PHOTO_TYPES.includes(file.type)) {
    throw new Error("Photo must be a JPG, PNG or WebP image");
  }
  if (file.size > MAX_PHOTO_BYTES) {
    throw new Error("Photo must be 3 MB or smaller");
  }

  const path = workerPhotoPath(agencyId, workerId);
  const admin = createAdminClient();
  const { error } = await admin.storage
    .from("worker-photos")
    .upload(path, Buffer.from(await file.arrayBuffer()), {
      contentType: file.type,
      upsert: true,
    });

  if (error) {
    throw new Error("Could not upload photo");
  }

  return path;
}

export async function signedPhotoUrl(path: string): Promise<string | null> {
  const admin = createAdminClient();
  const { data, error } = await admin.storage
    .from("worker-photos")
    .createSignedUrl(path, 60 * 60);

  return error ? null : data.signedUrl;
}
