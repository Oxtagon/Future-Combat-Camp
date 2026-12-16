"use client";

import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, CameraOff, LoaderCircle, X } from "lucide-react";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

type ScannerStatus = "starting" | "scanning" | "denied" | "unavailable";

export function CameraQrScanner({
  open,
  onOpenChange,
  onDetected,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDetected: (value: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const onDetectedRef = useRef(onDetected);
  const [status, setStatus] = useState<ScannerStatus>("starting");

  useEffect(() => {
    onDetectedRef.current = onDetected;
  }, [onDetected]);

  useEffect(() => {
    if (!open) return;

    const video = videoRef.current;
    let cancelled = false;
    let handled = false;
    let stream: MediaStream | null = null;
    let timer: number | undefined;
    const resetTimer = window.setTimeout(() => {
      if (!cancelled) setStatus("starting");
    }, 0);
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });

    const stopStream = () => {
      stream?.getTracks().forEach((track) => track.stop());
      stream = null;
    };

    const scanFrame = () => {
      if (cancelled || handled) return;

      if (
        video &&
        video.readyState >= 2 &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        context
      ) {
        const scale = Math.min(
          1,
          640 / Math.max(video.videoWidth, video.videoHeight),
        );
        canvas.width = Math.round(video.videoWidth * scale);
        canvas.height = Math.round(video.videoHeight * scale);
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);

        try {
          const result = jsQR(pixels.data, pixels.width, pixels.height, {
            inversionAttempts: "attemptBoth",
          });

          if (result?.data) {
            handled = true;
            stopStream();
            onDetectedRef.current(result.data);
            onOpenChange(false);
            return;
          }
        } catch {
          // Ignore a single unreadable frame and keep scanning.
        }
      }

      timer = window.setTimeout(scanFrame, 250);
    };

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus("unavailable");
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: "environment" } },
        });

        if (cancelled) {
          stopStream();
          return;
        }

        if (!video) return;
        video.srcObject = stream;
        await video.play();
        if (cancelled) return;

        setStatus("scanning");
        scanFrame();
      } catch (error) {
        if (cancelled) return;
        const name = error instanceof DOMException ? error.name : "";
        setStatus(
          name === "NotAllowedError" || name === "SecurityError"
            ? "denied"
            : "unavailable",
        );
      }
    }

    void start();

    return () => {
      cancelled = true;
      window.clearTimeout(resetTimer);
      if (timer) window.clearTimeout(timer);
      stopStream();
      if (video) video.srcObject = null;
    };
  }, [open, onOpenChange]);

  const statusMessage = {
    starting: "Menyiapkan kamera...",
    scanning: "Arahkan kamera ke QR code member atau visitor.",
    denied:
      "Izin kamera ditolak. Izinkan kamera di pengaturan browser atau ketik kode manual.",
    unavailable:
      "Kamera tidak tersedia di perangkat/browser ini. Gunakan input kode manual.",
  }[status];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="center"
        showCloseButton={false}
        className="max-w-[440px] rounded-[2rem] border-0 bg-white px-5 pb-6 pt-5 text-foreground shadow-[0_24px_70px_rgba(8,18,74,0.35)]"
      >
        <SheetHeader className="gap-0 p-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <SheetTitle className="flex items-center gap-2 text-xl font-semibold tracking-tight">
                <Camera className="size-5" />
                Pindai QR dengan kamera
              </SheetTitle>
              <SheetDescription className="mt-1 text-sm text-muted-foreground">
                QR member/visitor berganti otomatis setiap 1 menit.
              </SheetDescription>
            </div>
            <SheetClose
              render={
                <button
                  type="button"
                  aria-label="Tutup kamera"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground/[0.05] text-foreground transition-colors hover:bg-foreground/[0.09]"
                />
              }
            >
              <X className="size-5" />
            </SheetClose>
          </div>
        </SheetHeader>

        <div className="relative mt-5 overflow-hidden rounded-[1.5rem] bg-black">
          <video
            ref={videoRef}
            muted
            playsInline
            className="aspect-square w-full object-cover"
          />
          {status !== "scanning" ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/85 px-6 text-center text-sm text-white">
              {status === "starting" ? (
                <LoaderCircle className="size-6 animate-spin" />
              ) : (
                <CameraOff className="size-6" />
              )}
              <p>{statusMessage}</p>
            </div>
          ) : (
            <>
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="size-3/5 rounded-2xl border-2 border-white/90 shadow-[0_0_0_999px_rgba(0,0,0,0.35)]" />
              </div>
              <p className="absolute inset-x-0 bottom-3 mx-auto w-fit rounded-full bg-black/65 px-3 py-1 text-xs text-white">
                Memindai QR...
              </p>
            </>
          )}
        </div>

        {status === "denied" || status === "unavailable" ? (
          <p className="mt-4 rounded-2xl bg-fcc-ending/10 px-4 py-3 text-sm text-fcc-ending">
            {statusMessage}
          </p>
        ) : (
          <p className="mt-4 text-center text-xs text-muted-foreground">
            Kamera hanya dipakai untuk membaca QR dan tidak merekam.
          </p>
        )}
      </SheetContent>
    </Sheet>
  );
}
