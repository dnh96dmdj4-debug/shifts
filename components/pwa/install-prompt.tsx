"use client";

import { useEffect, useState } from "react";
import { Button, Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function InstallPrompt() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    function handlePrompt(event: Event) {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    }

    window.addEventListener("beforeinstallprompt", handlePrompt);
    return () => window.removeEventListener("beforeinstallprompt", handlePrompt);
  }, []);

  if (!promptEvent || dismissed) return null;

  async function install() {
    if (!promptEvent) return;
    await promptEvent.prompt();
    await promptEvent.userChoice;
    setPromptEvent(null);
  }

  return (
    <Card className="mb-5">
      <CardHeader>
        <CardTitle>Install Rota</CardTitle>
        <CardDescription>
          Add Rota to your home screen for quicker access.
        </CardDescription>
      </CardHeader>
      <div className="flex gap-2">
        <Button type="button" onClick={() => void install()}>
          Install app
        </Button>
        <Button type="button" variant="ghost" onClick={() => setDismissed(true)}>
          Not now
        </Button>
      </div>
    </Card>
  );
}
