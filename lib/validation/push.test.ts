import { describe, expect, it } from "vitest";
import {
  notificationInputSchema,
  pushSubscriptionSchema,
  unsubscribeSchema,
} from "./push";

describe("push validation", () => {
  it("accepts a valid subscription", () => {
    expect(
      pushSubscriptionSchema.safeParse({
        endpoint: "https://push.example.com/subscription",
        keys: { p256dh: "key", auth: "secret" },
      }).success,
    ).toBe(true);
  });

  it("rejects invalid endpoints", () => {
    expect(
      pushSubscriptionSchema.safeParse({
        endpoint: "not-a-url",
        keys: { p256dh: "key", auth: "secret" },
      }).success,
    ).toBe(false);
    expect(unsubscribeSchema.safeParse({ endpoint: "" }).success).toBe(false);
  });

  it("only allows links inside the app", () => {
    expect(
      notificationInputSchema.safeParse({
        title: "New shift",
        body: "A shift is available.",
        href: "/shifts/123",
      }).success,
    ).toBe(true);
    expect(
      notificationInputSchema.safeParse({
        title: "New shift",
        body: "A shift is available.",
        href: "https://example.com",
      }).success,
    ).toBe(false);
  });
});
