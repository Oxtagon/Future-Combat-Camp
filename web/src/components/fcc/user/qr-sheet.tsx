"use client";

import { useEffect, useRef } from "react";
import { Clock } from "lucide-react";
import gsap from "gsap";
import { MockQr } from "@/components/fcc/user/mock-qr";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useRotatingCode } from "@/hooks/use-rotating-code";
import {
  userMember,
  userQrBaseCode,
  userToday,
  type UserSession,
} from "@/lib/data/user";

export function QrSheet({
  open,
  onOpenChange,
  session,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  session: UserSession;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        data-lenis-prevent=""
        className="mx-auto max-h-[calc(100svh-1rem)] max-w-[480px] touch-pan-y overflow-y-auto overscroll-contain rounded-t-[2.5rem] border-0 bg-white px-5 pb-8 pt-4 text-[#101633] shadow-[0_-20px_60px_rgba(8,18,74,0.24)]"
      >
        <QrSheetBody session={session} onOpenChange={onOpenChange} />
      </SheetContent>
    </Sheet>
  );
}

function QrSheetBody({
  session,
  onOpenChange,
}: {
  session: UserSession;
  onOpenChange: (open: boolean) => void;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const { code, secondsLeft, progress } = useRotatingCode(userQrBaseCode);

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
  }, []);

  return (
    <div ref={contentRef}>
      <SheetHeader className="gap-0 p-0">
        <div data-qr-handle className="mx-auto h-1.5 w-12 rounded-full bg-[#c8d4e8]" />
        <SheetTitle className="sr-only">QR Absen</SheetTitle>
        <SheetDescription className="sr-only">
          Tunjukkan ke admin saat tiba · kode berganti tiap 1 menit
        </SheetDescription>
      </SheetHeader>

      <div data-qr-card className="mt-4 rounded-[1.75rem] border border-[#dbe4ff] bg-[#f8faff] p-4">
        <MockQr
          value={code}
          className="mx-auto max-w-[240px] rounded-2xl"
          label={`QR absen ${userMember.name}`}
        />
        <div className="mt-4 text-center">
          <p className="text-base font-extrabold">{userMember.name}</p>
          <p className="mt-1 text-sm text-[#6d7994]">
            Muay Thai · {session.label} · {userToday.fullDate}
          </p>
          <p className="mt-2 break-all font-mono text-sm font-extrabold tracking-wider text-[#2046e9]">
            {code}
          </p>
          <div className="mx-auto mt-2 h-1.5 max-w-[220px] overflow-hidden rounded-full bg-[#dbe4ff]">
            <div
              className="h-full rounded-full bg-[#2046e9] transition-[width] duration-1000 ease-linear"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-[#6d7994]">
            Kode unik berganti dalam {secondsLeft} detik
          </p>
        </div>
      </div>

      <div data-qr-status className="mt-5 flex justify-center">
        <span className="flex items-center gap-2 rounded-full bg-[#eef3ff] px-4 py-2 text-sm font-semibold text-[#58688b]">
          <Clock className="size-4" />
          Menunggu dipindai admin
        </span>
      </div>
    </div>
  );
}
