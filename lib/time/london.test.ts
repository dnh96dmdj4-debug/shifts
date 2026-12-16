import { describe, expect, it } from "vitest";
import { formatLondonInput, londonLocalToIso } from "./london";

describe("London local time", () => {
  it("converts winter local time to UTC", () => {
    expect(londonLocalToIso("2026-01-15T09:00")).toBe("2026-01-15T09:00:00.000Z");
  });

  it("converts summer local time to UTC", () => {
    expect(londonLocalToIso("2026-07-15T09:00")).toBe("2026-07-15T08:00:00.000Z");
  });

  it("formats UTC back to London local time", () => {
    expect(formatLondonInput("2026-07-15T08:00:00.000Z")).toBe("2026-07-15T09:00");
    expect(formatLondonInput("2026-01-15T09:00:00.000Z")).toBe("2026-01-15T09:00");
  });

  it("rejects invalid local input", () => {
    expect(londonLocalToIso("2026-02-30T09:00")).toBeNull();
  });
});
