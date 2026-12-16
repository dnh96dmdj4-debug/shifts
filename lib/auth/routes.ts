export type Role = "owner" | "admin" | "worker" | "supervisor";

export function homeForRole(role: Role): string {
  switch (role) {
    case "owner":
      return "/owner";
    case "admin":
      return "/admin";
    case "worker":
      return "/shifts";
    case "supervisor":
      return "/scan";
  }
}

export function loginForRole(role: Role): string {
  switch (role) {
    case "worker":
      return "/worker/login";
    case "supervisor":
      return "/scan/login";
    default:
      return "/admin/login";
  }
}

export function requiredRoleForPath(pathname: string): Role | null {
  if (pathname.startsWith("/admin")) return "admin";
  if (pathname.startsWith("/owner")) return "owner";
  if (pathname.startsWith("/scan")) return "supervisor";
  if (
    pathname.startsWith("/shifts") ||
    pathname.startsWith("/availability") ||
    pathname.startsWith("/check-in") ||
    pathname.startsWith("/payslips") ||
    pathname.startsWith("/profile")
  ) {
    return "worker";
  }
  return null;
}

export function isProtectedPath(pathname: string): boolean {
  return requiredRoleForPath(pathname) !== null || pathname === "/set-new-password";
}
