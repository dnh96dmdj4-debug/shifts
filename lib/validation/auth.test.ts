import { describe, expect, it } from "vitest";
import { loginSchema, newPasswordSchema } from "./auth";

describe("auth validation", () => {
  it("requires a valid email, password and agency slug", () => {
    expect(
      loginSchema.safeParse({
        email: "worker@example.com",
        password: "secret",
        agencySlug: "agency-one",
      }).success,
    ).toBe(true);

    expect(
      loginSchema.safeParse({
        email: "not-an-email",
        password: "secret",
        agencySlug: "agency-one",
      }).success,
    ).toBe(false);
  });

  it("requires matching passwords of at least 8 characters", () => {
    expect(
      newPasswordSchema.safeParse({
        password: "long-enough",
        confirmPassword: "long-enough",
      }).success,
    ).toBe(true);

    expect(
      newPasswordSchema.safeParse({
        password: "short",
        confirmPassword: "short",
      }).success,
    ).toBe(false);

    expect(
      newPasswordSchema.safeParse({
        password: "long-enough",
        confirmPassword: "different",
      }).success,
    ).toBe(false);
  });
});
