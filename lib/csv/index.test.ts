import { describe, expect, it } from "vitest";
import { escapeCsvCell } from "./index";

describe("escapeCsvCell", () => {
  it("returns empty string for nullish values", () => {
    expect(escapeCsvCell(null)).toBe("");
    expect(escapeCsvCell(undefined)).toBe("");
  });

  it("prefixes formula-like values", () => {
    expect(escapeCsvCell("=1+1")).toBe("'=1+1");
    expect(escapeCsvCell("+SUM(A1)")).toBe("'+SUM(A1)");
    expect(escapeCsvCell("-2")).toBe("'-2");
    expect(escapeCsvCell("@cmd")).toBe("'@cmd");
  });

  it("leaves normal values unchanged", () => {
    expect(escapeCsvCell("Alice")).toBe("Alice");
    expect(escapeCsvCell(12.5)).toBe("12.5");
  });
});
