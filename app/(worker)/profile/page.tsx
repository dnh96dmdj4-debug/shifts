import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

export const metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <main className="mx-auto w-full max-w-lg px-4 py-6">
      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>Your account details will appear here.</CardDescription>
        </CardHeader>
      </Card>
    </main>
  );
}
