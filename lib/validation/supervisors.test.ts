import { describe, expect, it } from "vitest";
import {
  createClientSchema,
  createSupervisorSchema,
  resetSupervisorPasswordSchema,
} from "./supervisors";

const clientId = "11111111-1111-4111-8111-111111111111";

describe("supervisor validation", () => {
  it("validates client details", () => {
    expect(createClientSchema.safeParse({ name: "Central Clinic" }).success).toBe(true);
    expect(createClientSchema.safeParse({ name: "C" }).success).toBe(false);
  });

  it("requires a password of at least 8 characters", () => {
    expect(
      createSupervisorSchema.safeParse({
        fullName: "Site Supervisor",
        email: "supervisor@example.com",
        password: "long-enough",
        clientId,
      }).success,
    ).toBe(true);

    expect(
      createSupervisorSchema.safeParse({
        fullName: "Site Supervisor",
        email: "supervisor@example.com",
        password: "short",
        clientId,
      }).success,
    ).toBe(false);
  });

  it("validates password resets", () => {
    expect(
      resetSupervisorPasswordSchema.safeParse({
        supervisorId: clientId,
        password: "another-password",
      }).success,
    ).toBe(true);
  });
});
