import Link from "next/link";
import { SignOutButton } from "@/components/auth/sign-out-button";

export default function SupervisorAreaLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-full bg-stone-50">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex w-full max-w-md items-center justify-between px-6 py-4">
          <Link href="/scan" className="text-base font-semibold tracking-tight">
            Rota
          </Link>
          <SignOutButton />
        </div>
      </header>
      {children}
    </div>
  );
}
