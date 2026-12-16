import { describe, expect, it } from "vitest";
import { agencySlugFromName, createAgencySchema } from "./owner";

describe("owner validation", () => {
  it("creates agency slugs from names", () => {
    expect(agencySlugFromName("  North London Staffing  ")).toBe("north-london-staffing");
    expect(agencySlugFromName("Agency & Co.")).toBe("agency-co");
  });

  it("validates agency onboarding input", () => {
    const parsed = createAgencySchema.safeParse({
      name: "Demo Agency",
      slug: "demo-agency",
      adminEmail: "admin@example.com",
      adminFullName: "Demo Admin",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.timezone).toBe("Europe/London");
      expect(parsed.data.roundingMinutes).toBe(0);
    }
  });
});
