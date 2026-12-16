import Link from "next/link";
import { BottomNav } from "@/components/worker/bottom-nav";
import { SignOutButton } from "@/components/auth/sign-out-button";

export default function WorkerAreaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-stone-50 pb-20">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex w-full max-w-lg items-center justify-between px-4 py-3">
          <Link href="/shifts" className="text-base font-semibold tracking-tight">
            Rota
          </Link>
          <SignOutButton />
        </div>
      </header>
      {children}
      <BottomNav />
    </div>
  );
}
