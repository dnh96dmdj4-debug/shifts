import { describe, expect, it } from "vitest";
import { securityHeaders } from "./security-headers";

function findHeader(headers: Array<{ key: string; value: string }>, key: string) {
  return headers.find((header) => header.key === key)?.value;
}

describe("security headers", () => {
  it("uses a restrictive frame and content type policy in every environment", () => {
    const headers = securityHeaders("development");
    expect(findHeader(headers, "X-Frame-Options")).toBe("DENY");
    expect(findHeader(headers, "X-Content-Type-Options")).toBe("nosniff");
    expect(findHeader(headers, "Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    expect(findHeader(headers, "Permissions-Policy")).toContain("geolocation=()");
  });

  it("adds a Content Security Policy in production", () => {
    const headers = securityHeaders("production");
    const csp = findHeader(headers, "Content-Security-Policy");

    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("form-action 'self'");
  });

  it("does not add a Content Security Policy in development", () => {
    expect(
      findHeader(securityHeaders("development"), "Content-Security-Policy"),
    ).toBeUndefined();
  });
});
