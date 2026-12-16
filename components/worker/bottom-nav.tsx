"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { href: "/shifts", label: "Shifts" },
  { href: "/availability", label: "Availability" },
  { href: "/check-in", label: "Check-in" },
  { href: "/payslips", label: "Payslips" },
  { href: "/profile", label: "Profile" },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Worker navigation"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-stone-200 bg-white/95 backdrop-blur"
    >
      <div className="mx-auto grid w-full max-w-lg grid-cols-5">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "px-1 py-3 text-center text-xs font-medium",
                active ? "text-stone-900" : "text-stone-500",
              )}
            >
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
