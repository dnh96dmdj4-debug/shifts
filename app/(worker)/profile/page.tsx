import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Tag,
} from "@/components/ui";
import { PushControls } from "@/components/pwa/push-controls";
import { markNotificationReadAction } from "@/lib/worker/notification-actions";
import { getNotifications, getPushSubscriptionCount } from "@/lib/worker/notifications";
import { getWorkerContext } from "@/lib/worker/context";
import { formatLondonDateTime } from "@/lib/time/london";

export const metadata = { title: "Profile" };
export const instant = false;

export default async function ProfilePage() {
  const ctx = await getWorkerContext();
  if (!ctx) {
    return <main className="p-6 text-sm text-stone-600">Worker access required.</main>;
  }

  const [notifications, subscriptionCount] = await Promise.all([
    getNotifications(ctx.agencyId, ctx.userId),
    getPushSubscriptionCount(ctx.agencyId, ctx.userId),
  ]);

  return (
    <main className="mx-auto w-full max-w-lg space-y-5 px-4 py-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight text-stone-900">Profile</h1>
        <p className="text-sm text-stone-600">Signed in as {ctx.fullName}.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Notifications</CardTitle>
          <CardDescription>
            Get a device notification when your agency sends an update.
          </CardDescription>
        </CardHeader>
        <PushControls
          publicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null}
          initialEnabled={subscriptionCount > 0}
        />
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Inbox</CardTitle>
          <CardDescription>Recent messages from your agency.</CardDescription>
        </CardHeader>
        <div className="space-y-3">
          {notifications.length === 0 ? (
            <p className="text-sm text-stone-500">No messages yet.</p>
          ) : (
            notifications.map((notification) => (
              <div
                key={notification.id}
                className="space-y-2 rounded-md border border-stone-200 p-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-stone-900">
                      {notification.title}
                    </p>
                    <p className="text-sm text-stone-600">{notification.body}</p>
                  </div>
                  {notification.readAt ? (
                    <Tag tone="neutral">read</Tag>
                  ) : (
                    <Tag tone="warning">new</Tag>
                  )}
                </div>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-xs text-stone-500">
                    {formatLondonDateTime(notification.createdAt)}
                  </p>
                  {notification.href ? (
                    <a
                      href={notification.href}
                      className="text-xs text-stone-900 underline"
                    >
                      Open
                    </a>
                  ) : null}
                  {notification.readAt ? null : (
                    <form action={markNotificationReadAction}>
                      <input
                        type="hidden"
                        name="notificationId"
                        value={notification.id}
                      />
                      <Button type="submit" variant="ghost" size="sm">
                        Mark as read
                      </Button>
                    </form>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </main>
  );
}
