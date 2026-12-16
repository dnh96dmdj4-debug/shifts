import { AgencyPicker } from "@/components/auth/agency-picker";

export const metadata = { title: "Choose agency" };
export const instant = false;

export default async function AgencyPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string }>;
}) {
  const { role } = await searchParams;
  const safeRole = role === "worker" || role === "supervisor" ? role : "admin";

  return <AgencyPicker role={safeRole} />;
}
