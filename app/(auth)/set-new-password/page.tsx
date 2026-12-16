import { PasswordForm } from "@/components/auth/password-form";

export const metadata = { title: "Set new password" };

export default function SetNewPasswordPage() {
  return (
    <PasswordForm
      title="Set a new password"
      description="You must change your temporary password before continuing."
    />
  );
}
