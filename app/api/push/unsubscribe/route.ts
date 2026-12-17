import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { unsubscribeSchema } from "@/lib/validation/push";
import { getWorkerContext } from "@/lib/worker/context";

export async function POST(request: Request) {
  const ctx = await getWorkerContext();
  if (!ctx) {
    return NextResponse.json({ error: "Worker access required" }, { status: 403 });
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = unsubscribeSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid subscription" }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("push_subscriptions")
    .delete()
    .eq("agency_id", ctx.agencyId)
    .eq("profile_id", ctx.userId)
    .eq("endpoint", parsed.data.endpoint);

  if (error) {
    return NextResponse.json({ error: "Could not remove subscription" }, { status: 500 });
  }

  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
