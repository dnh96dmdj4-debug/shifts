import { describe, expect, it } from "vitest";
import { createShiftSchema, updateShiftSchema } from "./shifts";

const clientId = "11111111-1111-4111-8111-111111111111";
const shiftId = "22222222-2222-4222-8222-222222222222";

const base = {
  clientId,
  title: "Support worker",
  startLocal: "2026-02-01T09:00",
  endLocal: "2026-02-01T17:00",
};

describe("shift validation", () => {
  it("accepts a complete shift", () => {
    const parsed = createShiftSchema.safeParse(base);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.bookingMode).toBe("instant");
      expect(parsed.data.slots).toBe(1);
    }
  });

  it("rejects an end time before the start time", () => {
    expect(
      createShiftSchema.safeParse({
        ...base,
        endLocal: "2026-02-01T08:00",
      }).success,
    ).toBe(false);
  });

  it("requires a shift id when updating", () => {
    expect(updateShiftSchema.safeParse(base).success).toBe(false);
    expect(updateShiftSchema.safeParse({ ...base, shiftId }).success).toBe(true);
  });
});
