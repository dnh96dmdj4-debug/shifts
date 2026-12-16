import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Admin login" };

export default function AdminLoginPage() {
  return <LoginForm role="admin" />;
}
