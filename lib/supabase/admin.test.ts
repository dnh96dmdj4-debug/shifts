import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("admin supabase client module", () => {
  it("is marked server-only", () => {
    const source = readFileSync("lib/supabase/admin.ts", "utf8");
    expect(source).toContain('import "server-only";');
    expect(source).toContain("SUPABASE_SERVICE_ROLE_KEY");
  });
});
