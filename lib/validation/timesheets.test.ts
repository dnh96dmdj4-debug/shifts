import { describe, expect, it } from "vitest";
import { timesheetHoursSchema, timesheetStatusSchema } from "./timesheets";

const bookingId = "11111111-1111-4111-8111-111111111111";

describe("timesheet validation", () => {
  it("accepts hours between 0 and 24", () => {
    expect(timesheetHoursSchema.safeParse({ bookingId, hours: 7.5 }).success).toBe(true);
    expect(timesheetHoursSchema.safeParse({ bookingId, hours: 25 }).success).toBe(false);
  });

  it("only allows pending and approved statuses", () => {
    expect(
      timesheetStatusSchema.safeParse({ bookingId, status: "approved" }).success,
    ).toBe(true);
    expect(
      timesheetStatusSchema.safeParse({ bookingId, status: "exported" }).success,
    ).toBe(false);
  });
});
