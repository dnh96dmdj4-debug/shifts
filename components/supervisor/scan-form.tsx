"use client";

import { useActionState, useCallback, useEffect, useRef, useState } from "react";
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui";
import { scanAction, type ScanState } from "@/lib/supervisor/scan-actions";

const initialState: ScanState = {};

type DetectedCode = { rawValue: string };
type BarcodeDetectorLike = new (options: { formats: string[] }) => {
  detect(source: HTMLVideoElement): Promise<DetectedCode[]>;
};

export function ScanForm() {
  const [state, formAction, pending] = useActionState(scanAction, initialState);
  const [token, setToken] = useState("");
  const [cameraMessage, setCameraMessage] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<number | null>(null);
  const activeRef = useRef(false);

  const stopCamera = useCallback(() => {
    activeRef.current = false;
    setCameraActive(false);
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  async function startCamera() {
    const Detector = (window as unknown as { BarcodeDetector?: BarcodeDetectorLike })
      .BarcodeDetector;

    if (!Detector || !navigator.mediaDevices?.getUserMedia) {
      setCameraMessage("Camera scanning is not supported here. Paste the code instead.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      const detector = new Detector({ formats: ["qr_code"] });
      activeRef.current = true;
      setCameraMessage("Point the camera at the worker's code.");

      const detect = async () => {
        if (!activeRef.current) return;
        const video = videoRef.current;
        if (video && video.readyState >= 2) {
          try {
            const codes = await detector.detect(video);
            const first = codes[0]?.rawValue;
            if (first) {
              setToken(first);
              setCameraMessage("Code captured. Choose check-in or check-out.");
              stopCamera();
              return;
            }
          } catch {
            // Ignore frames that cannot be decoded.
          }
        }
        frameRef.current = requestAnimationFrame(() => void detect());
      };

      frameRef.current = requestAnimationFrame(() => void detect());
    } catch {
      setCameraMessage("Camera access was denied. Paste the code instead.");
      stopCamera();
    }
  }

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader>
          <CardTitle>Scan a worker code</CardTitle>
          <CardDescription>
            Scan the QR code, or paste it if the camera is unavailable.
          </CardDescription>
        </CardHeader>

        <div className="space-y-4">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`${cameraActive ? "block" : "hidden"} w-full rounded-md border border-stone-200 bg-stone-900`}
          />
          <Button
            type="button"
            variant="secondary"
            onClick={() => void startCamera()}
            className="w-full"
          >
            Start camera
          </Button>
          {cameraMessage ? (
            <p className="text-sm text-stone-600" role="status">
              {cameraMessage}
            </p>
          ) : null}

          <form action={formAction} className="space-y-4">
            <input type="hidden" name="token" value={token} />
            <Input
              label="Check-in code"
              name="code"
              value={token}
              onChange={(event) => setToken(event.target.value)}
              placeholder="Paste or scan a code"
              autoComplete="off"
              required
            />

            {state.error ? (
              <p className="text-sm text-red-700" role="alert">
                {state.error}
              </p>
            ) : null}
            {state.success ? (
              <p className="text-sm text-emerald-800" role="status">
                {state.success}
              </p>
            ) : null}

            <div className="grid grid-cols-2 gap-3">
              <Button type="submit" name="mode" value="in" disabled={pending || !token}>
                {pending ? "Saving..." : "Check in"}
              </Button>
              <Button
                type="submit"
                name="mode"
                value="out"
                variant="secondary"
                disabled={pending || !token}
              >
                Check out
              </Button>
            </div>
          </form>
        </div>
      </Card>
    </div>
  );
}
