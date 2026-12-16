import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/browser";

const querySchema = z.object({
  q: z.string().trim().max(100).optional(),
});

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const parsed = querySchema.safeParse({ q: searchParams.get("q") ?? undefined });

  if (!parsed.success) {
    return NextResponse.json({ agencies: [] });
  }

  const query = (parsed.data.q ?? "").trim().replace(/[,()]/g, " ");
  const supabase = createClient();

  let builder = supabase
    .from("agencies_public")
    .select("name, slug, logo_path")
    .order("name", { ascending: true })
    .limit(50);

  if (query) {
    builder = builder.or(`name.ilike.%${query}%,slug.ilike.%${query}%`);
  }

  const { data, error } = await builder;
  if (error) {
    return NextResponse.json({ agencies: [] }, { status: 500 });
  }

  return NextResponse.json({ agencies: data ?? [] });
}
