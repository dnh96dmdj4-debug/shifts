import Link from "next/link";
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Tag,
} from "@/components/ui";
import { WorkerForm } from "@/components/admin/worker-form";
import { WorkerPhotoForm } from "@/components/admin/worker-photo-form";
import { getAdminContext } from "@/lib/admin/context";
import { getWorker } from "@/lib/admin/workers";
import { resendInviteAction, setWorkerStatusAction } from "@/lib/workers/actions";

export const metadata = { title: "Worker details" };
export const instant = false;

export default async function WorkerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getAdminContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Admin access required.</main>;
  }

  const worker = await getWorker(ctx.agencyId, id);
  if (!worker) {
    return <main className="p-6 text-sm text-stone-600">Worker not found.</main>;
  }

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-6 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {worker.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={worker.photoUrl}
              alt=""
              className="h-16 w-16 rounded-full object-cover"
            />
          ) : (
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-stone-200 text-lg font-semibold text-stone-700">
              {worker.fullName.slice(0, 2).toUpperCase()}
            </span>
          )}
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
              {worker.fullName}
            </h1>
            <p className="text-sm text-stone-600">{worker.email}</p>
            <div className="mt-2">
              <Tag
                tone={
                  worker.status === "active"
                    ? "success"
                    : worker.status === "suspended"
                      ? "danger"
                      : "warning"
                }
              >
                {worker.status}
              </Tag>
            </div>
          </div>
        </div>
        <Link href="/admin/workers">
          <Button variant="secondary">Back</Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <Card>
          <CardHeader>
            <CardTitle>Worker details</CardTitle>
            <CardDescription>Edit contact and emergency information.</CardDescription>
          </CardHeader>
          <WorkerForm initial={worker} />
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Account</CardTitle>
              <CardDescription>
                {worker.mustChangePassword
                  ? "Invite pending. Password not yet set."
                  : "Password set."}
              </CardDescription>
            </CardHeader>
            <div className="space-y-3">
              <form action={resendInviteAction}>
                <input type="hidden" name="workerId" value={worker.id} />
                <Button variant="secondary" type="submit" className="w-full">
                  Resend invite
                </Button>
              </form>

              <form action={setWorkerStatusAction}>
                <input type="hidden" name="workerId" value={worker.id} />
                <input
                  type="hidden"
                  name="status"
                  value={worker.status === "suspended" ? "active" : "suspended"}
                />
                <Button
                  variant={worker.status === "suspended" ? "secondary" : "danger"}
                  type="submit"
                  className="w-full"
                >
                  {worker.status === "suspended" ? "Reactivate" : "Suspend"}
                </Button>
              </form>
            </div>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Photo</CardTitle>
              <CardDescription>Private storage, shown with a signed URL.</CardDescription>
            </CardHeader>
            <WorkerPhotoForm workerId={worker.id} />
          </Card>
        </div>
      </div>
    </main>
  );
}
