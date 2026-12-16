"use client";

import { useEffect, useRef } from "react";
import { Clock, X } from "lucide-react";
import gsap from "gsap";
import { MockQr } from "@/components/fcc/user/mock-qr";
import {
  Sheet,
  SheetClose,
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
        className="mx-auto max-w-[480px] rounded-t-[2.5rem] border-0 bg-white px-5 pb-8 pt-4 text-[#101633] shadow-[0_-20px_60px_rgba(8,18,74,0.24)]"
      >
        <QrSheetBody session={session} />
      </SheetContent>
    </Sheet>
  );
}

function QrSheetBody({ session }: { session: UserSession }) {
  const contentRef = useRef<HTMLDivElement>(null);
  const { code, secondsLeft, progress } = useRotatingCode(userQrBaseCode);

  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({ defaults: { ease: "power3.out" } });
      timeline
        .fromTo("[data-qr-handle]", { y: 10, scaleX: 0.6, autoAlpha: 0 }, { y: 0, scaleX: 1, autoAlpha: 1, duration: 0.3 })
        .fromTo("[data-qr-header]", { y: 14, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.35 }, "-=0.2")
        .fromTo(
          "[data-qr-card]",
          { y: 22, scale: 0.94, autoAlpha: 0 },
          { y: 0, scale: 1, autoAlpha: 1, duration: 0.5, ease: "back.out(1.5)" },
          "-=0.2",
        )
        .fromTo("[data-qr-status]", { y: 10, scale: 0.92, autoAlpha: 0 }, { y: 0, scale: 1, autoAlpha: 1, duration: 0.32 }, "-=0.28")
        .fromTo("[data-qr-note]", { y: 8, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.3 }, "-=0.22");
    }, root);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={contentRef}>
      <SheetHeader className="gap-0 p-0">
        <div data-qr-handle className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-[#c8d4e8]" />
        <div data-qr-header className="flex items-start justify-between gap-3">
          <div>
            <SheetTitle className="text-xl font-extrabold tracking-tight">
              QR Absen
            </SheetTitle>
            <SheetDescription className="mt-1 text-sm text-[#6d7994]">
              Tunjukkan ke admin saat tiba · kode berganti tiap 1 menit
            </SheetDescription>
          </div>
          <SheetClose
            render={
              <button
                type="button"
                aria-label="Tutup QR absen"
                className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[#2046e9]"
              />
            }
          >
            <X className="size-5" />
          </SheetClose>
        </div>
      </SheetHeader>

      <div data-qr-card className="mt-5 rounded-[1.75rem] border border-[#dbe4ff] bg-[#f8faff] p-4">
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

      <p data-qr-note className="mt-4 text-center text-xs leading-5 text-[#77839d]">
        Hadir saat admin memindai QR ini. QR hanya berlaku untuk sesi yang kamu
        pilih.
      </p>
    </div>
  );
}
