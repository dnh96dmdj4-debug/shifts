import { describe, expect, it } from "vitest";
import { payslipUploadSchema } from "./payslips";

const workerId = "22222222-2222-4222-8222-222222222222";

describe("payslip validation", () => {
  it("accepts a valid payslip", () => {
    expect(
      payslipUploadSchema.safeParse({
        workerId,
        periodStart: "2026-01-01",
        periodEnd: "2026-01-31",
        gross: "1200.50",
        net: "960.40",
      }).success,
    ).toBe(true);
  });

  it("rejects an end date before the start date", () => {
    expect(
      payslipUploadSchema.safeParse({
        workerId,
        periodStart: "2026-02-01",
        periodEnd: "2026-01-31",
        gross: 1200,
        net: 960,
      }).success,
    ).toBe(false);
  });
});
