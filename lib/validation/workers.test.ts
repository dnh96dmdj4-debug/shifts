import { describe, expect, it } from "vitest";
import { createWorkerSchema, workerStatusSchema } from "./workers";

describe("worker validation", () => {
  it("accepts a valid worker", () => {
    expect(
      createWorkerSchema.safeParse({
        fullName: "Alice Smith",
        email: "alice@example.com",
        phone: "07700 900123",
      }).success,
    ).toBe(true);
  });

  it("rejects invalid emails and short names", () => {
    expect(
      createWorkerSchema.safeParse({
        fullName: "A",
        email: "bad",
      }).success,
    ).toBe(false);
  });

  it("only allows active or suspended statuses", () => {
    expect(
      workerStatusSchema.safeParse({
        workerId: "11111111-1111-4111-8111-111111111111",
        status: "active",
      }).success,
    ).toBe(true);

    expect(
      workerStatusSchema.safeParse({
        workerId: "11111111-1111-4111-8111-111111111111",
        status: "invited",
      }).success,
    ).toBe(false);
  });
});
