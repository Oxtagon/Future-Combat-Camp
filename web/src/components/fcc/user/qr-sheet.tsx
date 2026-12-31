"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Clock } from "lucide-react";
import gsap from "gsap";
import { AnimatedQrCode } from "@/components/motion/qr-code";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatDateLongId } from "@/lib/date";
import {
  apiDateOnly,
  formatTimeRange,
  type AttendanceQrView,
} from "@/lib/member";

export function QrSheet({
  open,
  onOpenChange,
  qr,
  memberName,
  shown,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  qr: AttendanceQrView | null;
  memberName: string;
  shown: boolean;
}) {
  return (
    <Sheet open={open && Boolean(qr)} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        keepMounted
        data-lenis-prevent=""
        className="mx-auto max-h-[calc(100svh-1rem)] max-w-[480px] touch-pan-y overflow-y-auto overscroll-contain rounded-t-[2.5rem] border-0 bg-white px-5 pb-8 pt-4 text-[#101633] shadow-[0_-20px_60px_rgba(8,18,74,0.24)]"
      >
        <QrSheetBody
          qr={qr}
          shown={shown}
          memberName={memberName}
          onOpenChange={onOpenChange}
        />
      </SheetContent>
    </Sheet>
  );
}

function formatCountdown(seconds: number) {
  const safeSeconds = Math.max(0, seconds);
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

function QrSheetBody({
  qr,
  shown,
  memberName,
  onOpenChange,
}: {
  qr: AttendanceQrView | null;
  shown: boolean;
  memberName: string;
  onOpenChange: (open: boolean) => void;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const createdAtMs = qr ? new Date(qr.qr.createdAt).getTime() : 0;
  const expiresAtMs = qr ? new Date(qr.qr.expiresAt).getTime() : 0;
  const remainingMs = qr ? Math.max(0, expiresAtMs - nowMs) : 0;
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const durationMs = Math.max(1, expiresAtMs - createdAtMs);
  const progress = qr
    ? Math.min(1, Math.max(0, remainingMs / durationMs))
    : 0;
  const expired = Boolean(qr) && remainingMs <= 0;

  useEffect(() => {
    const interval = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const content = contentRef.current;
    const sheet =
      content?.closest<HTMLElement>('[data-slot="sheet-content"]') ??
      content?.parentElement;
    if (!sheet) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let startY = 0;
    let startTime = 0;
    let dragY = 0;
    let armed = false;
    let dragging = false;
    let animating = false;
    let timer: number | undefined;

    const resetInlineTransform = () => {
      sheet.style.transition = "";
      sheet.style.transform = "";
    };

    const snapBack = () => {
      if (reduceMotion) {
        dragY = 0;
        resetInlineTransform();
        return;
      }
      animating = true;
      sheet.style.transition =
        "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)";
      sheet.style.transform = "translateY(0px)";
      timer = window.setTimeout(() => {
        animating = false;
        dragY = 0;
        resetInlineTransform();
      }, 210);
    };

    const dismiss = () => {
      animating = true;
      if (reduceMotion) {
        onOpenChange(false);
        return;
      }
      sheet.style.transition =
        "transform 220ms cubic-bezier(0.4, 0, 1, 1)";
      sheet.style.transform = `translateY(${sheet.offsetHeight + 24}px)`;
      timer = window.setTimeout(() => onOpenChange(false), 210);
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (
        animating ||
        event.touches.length !== 1 ||
        sheet.scrollTop > 0
      ) {
        armed = false;
        return;
      }
      armed = true;
      dragging = false;
      dragY = 0;
      startY = event.touches[0].clientY;
      startTime = performance.now();
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (
        !armed ||
        animating ||
        event.touches.length !== 1 ||
        sheet.scrollTop > 0
      ) {
        return;
      }

      const deltaY = event.touches[0].clientY - startY;

      if (!dragging) {
        if (deltaY < -6) {
          armed = false;
          return;
        }
        if (deltaY < 6) return;
        dragging = true;
        sheet.style.transition = "none";
      }

      if (event.cancelable) event.preventDefault();
      dragY = Math.max(0, deltaY);
      sheet.style.transform = `translateY(${dragY}px)`;
    };

    const handleTouchEnd = () => {
      if (!dragging) {
        armed = false;
        return;
      }
      const elapsed = performance.now() - startTime;
      const velocity = dragY / Math.max(elapsed, 1);
      const threshold = Math.max(72, sheet.offsetHeight * 0.22);
      const shouldDismiss =
        dragY > threshold || (velocity > 0.55 && dragY > 24);

      armed = false;
      dragging = false;

      if (shouldDismiss) {
        dismiss();
      } else {
        snapBack();
      }
    };

    const handleTouchCancel = () => {
      armed = false;
      if (!dragging) return;
      dragging = false;
      snapBack();
    };

    sheet.addEventListener("touchstart", handleTouchStart, { passive: true });
    sheet.addEventListener("touchmove", handleTouchMove, { passive: false });
    sheet.addEventListener("touchend", handleTouchEnd, { passive: true });
    sheet.addEventListener("touchcancel", handleTouchCancel, {
      passive: true,
    });

    return () => {
      if (timer) window.clearTimeout(timer);
      sheet.removeEventListener("touchstart", handleTouchStart);
      sheet.removeEventListener("touchmove", handleTouchMove);
      sheet.removeEventListener("touchend", handleTouchEnd);
      sheet.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [onOpenChange]);

  useEffect(() => {
    if (!shown || !qr) return;
    const root = contentRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
      timeline
        .fromTo("[data-qr-handle]", { y: 10, scaleX: 0.6, autoAlpha: 0 }, { y: 0, scaleX: 1, autoAlpha: 1, duration: 0.3 })
        .fromTo(
          "[data-qr-card]",
          { y: 22, scale: 0.94, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.5, ease: "back.out(1.5)" },
          "-=0.2",
        )
        .fromTo("[data-qr-status]", { y: 10, scale: 0.92, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.32 }, "-=0.28");
    }, root);

    return () => ctx.revert();
  }, [shown, qr]);

  return (
    <div ref={contentRef}>
      <SheetHeader className="gap-0 p-0">
        <div data-qr-handle className="mx-auto h-1.5 w-12 rounded-full bg-[#c8d4e8]" />
        <SheetTitle className="sr-only">QR Absen</SheetTitle>
        <SheetDescription className="sr-only">
          Tunjukkan ke admin saat tiba · QR memiliki batas waktu
        </SheetDescription>
      </SheetHeader>

      <div data-qr-card className="mt-4 rounded-[1.75rem] border border-[#dbe4ff] bg-[#f8faff] p-4">
        <AnimatedQrCode
          value={qr?.qr.token ?? ""}
          shown={shown}
          size={240}
          labels={{ label: `QR absen ${memberName}` }}
          className="mx-auto rounded-2xl"
        />
        {qr ? (
          <div className="mt-4 text-center">
            <p className="text-base font-extrabold">{memberName}</p>
            <p className="mt-1 text-sm text-[#6d7994]">
              {qr.session.class.jenis} ·{" "}
              {formatTimeRange(qr.session.startTime, qr.session.endTime)} ·{" "}
              {formatDateLongId(apiDateOnly(qr.session.date))}
            </p>
            <p className="mt-2 break-all font-mono text-sm font-extrabold tracking-wider text-[#2046e9]">
              {qr.qr.token}
            </p>
            <div className="mx-auto mt-2 h-1.5 max-w-[220px] overflow-hidden rounded-full bg-[#dbe4ff]">
              <div
                className="h-full rounded-full bg-[#2046e9] transition-[width] duration-1000 ease-linear"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-[#6d7994]">
              {expired
                ? "QR kedaluwarsa. Kembali ke Beranda untuk membuat QR baru."
                : `Berlaku ${formatCountdown(secondsLeft)}`}
            </p>
          </div>
        ) : null}
      </div>

      <div data-qr-status className="mt-5 flex justify-center">
        <span
          className={
            expired
              ? "flex items-center gap-2 rounded-full bg-[#fff1f2] px-4 py-2 text-sm font-semibold text-[#b52835]"
              : "flex items-center gap-2 rounded-full bg-[#eef3ff] px-4 py-2 text-sm font-semibold text-[#58688b]"
          }
        >
          {expired ? (
            <AlertCircle className="size-4" />
          ) : (
            <Clock className="size-4" />
          )}
          {expired ? "QR kedaluwarsa" : "Menunggu dipindai admin"}
        </span>
      </div>
    </div>
  );
}
