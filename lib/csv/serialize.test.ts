import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./serialize";

describe("CSV serialization", () => {
  it("quotes commas, quotes and newlines", () => {
    expect(csvCell('Smith, "Jo"')).toBe('"Smith, ""Jo"""');
    expect(csvCell("line one\nline two")).toBe('"line one\nline two"');
  });

  it("builds rows with CRLF line endings", () => {
    expect(
      toCsv([
        ["name", "hours"],
        ["Alice", 7.5],
      ]),
    ).toBe("name,hours\r\nAlice,7.5");
  });
});
