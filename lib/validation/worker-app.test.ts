import { describe, expect, it } from "vitest";
import { availabilitySchema, bookingIdSchema, shiftIdSchema } from "./worker-app";

const id = "11111111-1111-4111-8111-111111111111";

describe("worker app validation", () => {
  it("validates shift and booking ids", () => {
    expect(shiftIdSchema.safeParse({ shiftId: id }).success).toBe(true);
    expect(bookingIdSchema.safeParse({ bookingId: "bad" }).success).toBe(false);
  });

  it("validates availability slots", () => {
    expect(
      availabilitySchema.safeParse({
        slots: [
          { weekday: 1, period: "morning" },
          { weekday: 7, period: "night" },
        ],
      }).success,
    ).toBe(true);

    expect(
      availabilitySchema.safeParse({
        slots: [{ weekday: 8, period: "morning" }],
      }).success,
    ).toBe(false);
  });
});
