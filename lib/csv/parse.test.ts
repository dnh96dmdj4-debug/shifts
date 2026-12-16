import { describe, expect, it } from "vitest";
import { parseCsv, parseWorkerCsv } from "./parse";

describe("parseCsv", () => {
  it("handles quoted commas and CRLF", () => {
    const rows = parseCsv('name,phone\r\n"Smith, John",07700 900123\r\n');
    expect(rows).toEqual([
      ["name", "phone"],
      ["Smith, John", "07700 900123"],
    ]);
  });
});

describe("parseWorkerCsv", () => {
  it("maps name, email and phone columns", () => {
    const result = parseWorkerCsv(
      "name,email,phone\nAlice,alice@example.com,07700 900001",
    );
    expect(result.errors).toEqual([]);
    expect(result.workers).toEqual([
      {
        fullName: "Alice",
        email: "alice@example.com",
        phone: "07700 900001",
      },
    ]);
  });

  it("reports invalid rows without losing valid ones", () => {
    const result = parseWorkerCsv(
      "name,email\nAlice,alice@example.com\nBob,not-an-email",
    );
    expect(result.workers).toHaveLength(1);
    expect(result.errors[0]).toContain("Row 3");
  });
});
