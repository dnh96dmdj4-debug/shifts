"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui";

type QrResponse = { token: string; expiresAt: number };

export function QrCode() {
  const [svg, setSvg] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function refresh() {
      try {
        const res = await fetch("/api/qr", { cache: "no-store" });
        if (!res.ok) throw new Error("Could not get QR code");

        const data = (await res.json()) as QrResponse;
        const markup = await QRCode.toString(data.token, {
          type: "svg",
          margin: 1,
          width: 260,
          errorCorrectionLevel: "M",
          color: { dark: "#1c1917", light: "#ffffff" },
        });

        if (active) {
          setSvg(markup);
          setError("");
        }
      } catch {
        if (active) setError("Could not load your QR code. Try again shortly.");
      }
    }

    void refresh();
    const interval = setInterval(() => void refresh(), 15_000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Your check-in code</CardTitle>
        <CardDescription>
          Show this to a supervisor. The code changes every 30 seconds.
        </CardDescription>
      </CardHeader>

      <div className="flex flex-col items-center gap-4">
        <div className="flex min-h-[260px] w-full items-center justify-center rounded-md border border-stone-200 bg-white p-3">
          {svg ? (
            // Generated locally from a signed token; no third-party QR service is used.
            <div
              aria-label="Worker check-in QR code"
              dangerouslySetInnerHTML={{ __html: svg }}
            />
          ) : (
            <p className="text-sm text-stone-500">Loading code...</p>
          )}
        </div>
        {error ? (
          <p className="text-sm text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        <p className="text-center text-xs text-stone-500">
          Keep your screen open until the supervisor confirms.
        </p>
      </div>
    </Card>
  );
}
