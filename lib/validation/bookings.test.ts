import { describe, expect, it } from "vitest";
import { bookingDecisionSchema } from "./bookings";

const bookingId = "11111111-1111-4111-8111-111111111111";

describe("booking validation", () => {
  it("accepts confirm or decline decisions", () => {
    expect(
      bookingDecisionSchema.safeParse({ bookingId, decision: "confirmed" }).success,
    ).toBe(true);
    expect(
      bookingDecisionSchema.safeParse({ bookingId, decision: "declined" }).success,
    ).toBe(true);
  });

  it("rejects unknown decisions", () => {
    expect(
      bookingDecisionSchema.safeParse({ bookingId, decision: "cancelled" }).success,
    ).toBe(false);
  });
});
