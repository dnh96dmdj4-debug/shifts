"use server";

import { revalidatePath } from "next/cache";
import { sendEmail } from "@/lib/email/resend";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { createAgencySchema } from "@/lib/validation/owner";

export type OwnerFormState = { error?: string; success?: string };

const MAX_LOGO_BYTES = 3 * 1024 * 1024;
const ALLOWED_LOGO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function temporaryPassword(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return `Rta!${Buffer.from(bytes).toString("base64url")}Aa1`;
}

export async function createAgencyAction(
  _prev: OwnerFormState,
  formData: FormData,
): Promise<OwnerFormState> {
  const caller = await createClient();
  const {
    data: { user },
  } = await caller.auth.getUser();

  if (!user) {
    return { error: "Sign in as the platform owner." };
  }

  const admin = createAdminClient();
  const { data: callerProfile } = await admin
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (callerProfile?.role !== "owner") {
    return { error: "Only the platform owner can create agencies." };
  }

  const parsed = createAgencySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug"),
    timezone: formData.get("timezone") ?? "Europe/London",
    roundingMinutes: formData.get("roundingMinutes") ?? 0,
    adminEmail: formData.get("adminEmail"),
    adminFullName: formData.get("adminFullName"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Check the agency details",
    };
  }

  const logo = formData.get("logo");
  if (logo instanceof File && logo.size > 0) {
    if (!ALLOWED_LOGO_TYPES.includes(logo.type)) {
      return { error: "Logo must be a JPG, PNG or WebP image" };
    }
    if (logo.size > MAX_LOGO_BYTES) {
      return { error: "Logo must be 3 MB or smaller" };
    }
  }

  const { data: agency, error: agencyError } = await admin
    .from("agencies")
    .insert({
      name: parsed.data.name,
      slug: parsed.data.slug,
      timezone: parsed.data.timezone,
      rounding_minutes: parsed.data.roundingMinutes,
    })
    .select("id")
    .single();

  if (agencyError || !agency) {
    return { error: "Could not create the agency. Check the slug is unique." };
  }

  let logoPath: string | null = null;
  if (logo instanceof File && logo.size > 0) {
    const path = `${agency.id}/logo`;
    const { error: uploadError } = await admin.storage
      .from("agency-logos")
      .upload(path, Buffer.from(await logo.arrayBuffer()), {
        contentType: logo.type,
        upsert: true,
      });

    if (!uploadError) {
      logoPath = admin.storage.from("agency-logos").getPublicUrl(path).data.publicUrl;
      await admin.from("agencies").update({ logo_path: logoPath }).eq("id", agency.id);
    }
  }

  const password = temporaryPassword();
  const { data: createdUser, error: userError } = await admin.auth.admin.createUser({
    email: parsed.data.adminEmail,
    password,
    email_confirm: false,
    user_metadata: { full_name: parsed.data.adminFullName },
  });

  if (userError || !createdUser.user) {
    await admin.from("agencies").delete().eq("id", agency.id);
    return { error: "Could not create the first admin account." };
  }

  const { error: profileError } = await admin.from("profiles").insert({
    id: createdUser.user.id,
    agency_id: agency.id,
    role: "admin",
    full_name: parsed.data.adminFullName,
    status: "active",
    must_change_password: true,
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(createdUser.user.id);
    await admin.from("agencies").delete().eq("id", agency.id);
    return { error: "Could not create the first admin profile." };
  }

  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: "invite",
    email: parsed.data.adminEmail,
    options: {
      redirectTo: `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/set-new-password`,
    },
  });

  if (linkError || !linkData?.properties?.action_link) {
    return {
      error:
        "Agency created, but the invite could not be sent. Resend the invite from admin settings.",
    };
  }

  try {
    await sendEmail({
      to: parsed.data.adminEmail,
      subject: "Your Rota admin invitation",
      html: `<p>Your Rota admin account is ready.</p><p><a href="${linkData.properties.action_link}">Set your password</a></p><p>This link expires soon. If you did not expect it, ignore this email.</p>`,
      text: `Set your Rota password: ${linkData.properties.action_link}`,
    });
  } catch {
    return {
      error:
        "Agency created, but the invite email failed. Resend the invite from admin settings.",
    };
  }

  revalidatePath("/owner");
  return {
    success: `Agency ${parsed.data.name} created. The admin invite has been sent.`,
  };
}
