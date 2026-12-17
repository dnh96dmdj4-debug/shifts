import Link from "next/link";
import { Button, Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";
import { getAdminContext } from "@/lib/admin/context";
import { getDashboardStats } from "@/lib/admin/dashboard";

export const metadata = { title: "Admin dashboard" };
export const instant = false;

export default async function AdminDashboardPage() {
  const ctx = await getAdminContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Admin access required.</main>;
  }

  const stats = await getDashboardStats(ctx.agencyId);
  const cards = [
    { label: "Active workers", value: stats.activeWorkers, href: "/admin/workers" },
    { label: "Published shifts", value: stats.publishedShifts, href: "/admin/shifts" },
    {
      label: "Pending bookings",
      value: stats.pendingBookings,
      href: "/admin/shifts",
    },
    {
      label: "Pending timesheets",
      value: stats.pendingTimesheets,
      href: "/admin/timesheets",
    },
  ];

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-6 py-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Admin dashboard
        </h1>
        <p className="text-sm text-stone-600">
          A quick view of what needs attention in your agency.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader>
              <CardDescription>{card.label}</CardDescription>
              <CardTitle className="text-3xl">{card.value}</CardTitle>
            </CardHeader>
            <Link href={card.href}>
              <Button variant="ghost" size="sm">
                Open
              </Button>
            </Link>
          </Card>
        ))}
      </div>
    </main>
  );
}
