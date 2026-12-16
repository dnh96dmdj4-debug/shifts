import { describe, expect, it } from "vitest";
import { scanSchema } from "./scan";

describe("scan validation", () => {
  it("accepts a token and a mode", () => {
    expect(scanSchema.safeParse({ token: "abc.def", mode: "in" }).success).toBe(true);
    expect(scanSchema.safeParse({ token: "abc.def", mode: "out" }).success).toBe(true);
  });

  it("rejects missing tokens and unknown modes", () => {
    expect(scanSchema.safeParse({ token: "", mode: "in" }).success).toBe(false);
    expect(scanSchema.safeParse({ token: "abc", mode: "break" }).success).toBe(false);
  });
});
