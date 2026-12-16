import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Worker login" };

export default function WorkerLoginPage() {
  return <LoginForm role="worker" />;
}
