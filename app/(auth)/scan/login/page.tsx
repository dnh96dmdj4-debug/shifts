import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Supervisor login" };

export default function SupervisorLoginPage() {
  return <LoginForm role="supervisor" />;
}
