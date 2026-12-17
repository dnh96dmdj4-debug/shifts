import Link from "next/link";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { InstallPrompt } from "@/components/pwa/install-prompt";

export default function AdminAreaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-full bg-stone-50">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-5">
            <Link href="/admin" className="text-base font-semibold tracking-tight">
              Rota
            </Link>
            <nav className="hidden items-center gap-4 text-sm text-stone-600 sm:flex">
              <Link href="/admin" className="hover:text-stone-900">
                Dashboard
              </Link>
              <Link href="/admin/workers" className="hover:text-stone-900">
                Workers
              </Link>
              <Link href="/admin/clients" className="hover:text-stone-900">
                Clients
              </Link>
              <Link href="/admin/shifts" className="hover:text-stone-900">
                Shifts
              </Link>
              <Link href="/admin/timesheets" className="hover:text-stone-900">
                Timesheets
              </Link>
              <Link href="/admin/notifications" className="hover:text-stone-900">
                Notifications
              </Link>
              <Link href="/admin/payslips" className="hover:text-stone-900">
                Payslips
              </Link>
              <Link href="/admin/audit" className="hover:text-stone-900">
                Audit
              </Link>
            </nav>
          </div>
          <SignOutButton />
        </div>
      </header>
      <div className="mx-auto w-full max-w-6xl px-6 pt-6">
        <InstallPrompt />
      </div>
      {children}
    </div>
  );
}
