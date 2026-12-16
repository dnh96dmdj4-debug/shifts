import { NextResponse } from "next/server";
import { createQrToken } from "@/lib/qr";
import { getWorkerContext } from "@/lib/worker/context";

export async function GET() {
  const ctx = await getWorkerContext();
  if (!ctx) {
    return NextResponse.json({ error: "Worker access required" }, { status: 403 });
  }

  try {
    const { token, expiresAt } = createQrToken(ctx.agencyId, ctx.userId);
    return NextResponse.json(
      { token, expiresAt },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "QR signing is not configured" }, { status: 500 });
  }
}
