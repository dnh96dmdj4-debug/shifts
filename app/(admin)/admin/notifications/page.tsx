import { NotificationForm } from "@/components/admin/notification-form";
import { Card, Table, TBody, TD, TH, THead, TR } from "@/components/ui";
import { getAdminContext } from "@/lib/admin/context";
import { getRecentNotifications } from "@/lib/admin/notifications";
import { formatLondonDateTime } from "@/lib/time/london";

export const metadata = { title: "Notifications" };
export const instant = false;

export default async function NotificationsPage() {
  const ctx = await getAdminContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Admin access required.</main>;
  }

  const notifications = await getRecentNotifications(ctx.agencyId);

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-6 py-10">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">
          Notifications
        </h1>
        <p className="text-sm text-stone-600">
          Send updates to workers and review recent messages.
        </p>
      </div>

      <NotificationForm />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-stone-900">Recent messages</h2>
        <Card className="p-0">
          {notifications.length === 0 ? (
            <p className="p-5 text-sm text-stone-500">No notifications sent yet.</p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Worker</TH>
                  <TH>Title</TH>
                  <TH>Message</TH>
                  <TH>Type</TH>
                  <TH>Sent</TH>
                  <TH aria-label="Link" />
                </TR>
              </THead>
              <TBody>
                {notifications.map((notification) => (
                  <TR key={notification.id}>
                    <TD>{notification.workerName ?? "—"}</TD>
                    <TD className="font-medium">{notification.title}</TD>
                    <TD>{notification.body}</TD>
                    <TD>{notification.type}</TD>
                    <TD>{formatLondonDateTime(notification.createdAt)}</TD>
                    <TD>
                      {notification.href ? (
                        <a href={notification.href} className="text-stone-900 underline">
                          Open
                        </a>
                      ) : null}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>
      </section>
    </main>
  );
}
