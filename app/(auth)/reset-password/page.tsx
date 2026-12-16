import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { PasswordForm } from "@/components/auth/password-form";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Reset password" };
export const instant = false;

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>;
}) {
  const { code } = await searchParams;
  const supabase = await createClient();

  let ready = false;
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    ready = !error;
  } else {
    const { data } = await supabase.auth.getUser();
    ready = !!data.user;
  }

  if (!ready) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
        <Card>
          <CardHeader>
            <CardTitle>Reset link expired</CardTitle>
            <CardDescription>
              Request a new reset link to choose a new password.
            </CardDescription>
          </CardHeader>
        </Card>
      </main>
    );
  }

  return (
    <PasswordForm
      title="Choose a new password"
      description="Enter a new password for your account."
    />
  );
}
