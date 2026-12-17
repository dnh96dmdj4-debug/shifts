"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

type PushControlsProps = {
  publicKey: string | null;
  initialEnabled: boolean;
};

function urlBase64ToUint8Array(value: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (value.length % 4)) % 4);
  const base64 = (value + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}

export function PushControls({ publicKey, initialEnabled }: PushControlsProps) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function enable() {
    if (!publicKey) {
      setMessage("Push notifications are not configured.");
      return;
    }
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) {
      setMessage("Push notifications are not supported on this device.");
      return;
    }

    setBusy(true);
    setMessage("");
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setMessage("Permission was not granted.");
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });

      const response = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subscription.toJSON()),
      });
      if (!response.ok) throw new Error("Could not save subscription");

      setEnabled(true);
      setMessage("Push notifications are on.");
    } catch {
      setMessage("Could not turn on push notifications. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    if (!("serviceWorker" in navigator)) return;

    setBusy(true);
    setMessage("");
    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        const response = await fetch("/api/push/unsubscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: subscription.endpoint }),
        });
        if (!response.ok) throw new Error("Could not remove subscription");
        await subscription.unsubscribe();
      }

      setEnabled(false);
      setMessage("Push notifications are off.");
    } catch {
      setMessage("Could not turn off push notifications. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-600">
        {enabled ? "Push notifications are on." : "Push notifications are off."}
      </p>
      <Button
        type="button"
        variant={enabled ? "secondary" : "primary"}
        onClick={() => void (enabled ? disable() : enable())}
        disabled={busy || (!enabled && !publicKey)}
      >
        {busy
          ? "Saving..."
          : enabled
            ? "Turn off notifications"
            : "Turn on notifications"}
      </Button>
      {message ? (
        <p className="text-sm text-stone-600" role="status">
          {message}
        </p>
      ) : null}
    </div>
  );
}
