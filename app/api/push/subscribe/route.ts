import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { pushSubscriptionSchema } from "@/lib/validation/push";
import { getWorkerContext } from "@/lib/worker/context";

export async function POST(request: Request) {
  const ctx = await getWorkerContext();
  if (!ctx) {
    return NextResponse.json({ error: "Worker access required" }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = pushSubscriptionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin.from("push_subscriptions").upsert(
    {
      agency_id: ctx.agencyId,
      profile_id: ctx.userId,
      endpoint: parsed.data.endpoint,
      keys: parsed.data.keys,
    },
    { onConflict: "endpoint" },
  );

  if (error) {
    return NextResponse.json({ error: "Could not save subscription" }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
