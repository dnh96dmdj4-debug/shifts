import { describe, expect, it } from "vitest";
import { homeForRole, loginForRole, requiredRoleForPath } from "./routes";

describe("auth routes", () => {
  it("maps roles to their home areas", () => {
    expect(homeForRole("owner")).toBe("/owner");
    expect(homeForRole("admin")).toBe("/admin");
    expect(homeForRole("worker")).toBe("/shifts");
    expect(homeForRole("supervisor")).toBe("/scan");
  });

  it("maps protected paths to required roles", () => {
    expect(requiredRoleForPath("/admin/workers")).toBe("admin");
    expect(requiredRoleForPath("/shifts")).toBe("worker");
    expect(requiredRoleForPath("/scan?t=abc")).toBe("supervisor");
    expect(requiredRoleForPath("/")).toBeNull();
  });

  it("uses the correct login screen", () => {
    expect(loginForRole("worker")).toBe("/worker/login");
    expect(loginForRole("supervisor")).toBe("/scan/login");
    expect(loginForRole("admin")).toBe("/admin/login");
  });
});
