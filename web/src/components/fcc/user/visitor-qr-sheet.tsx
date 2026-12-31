"use client";

import { Clock, X } from "lucide-react";
import { useEffect, useState } from "react";
import { AnimatedQrCode } from "@/components/motion/qr-code";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

export type VisitorQrDetails = {
  name: string;
  phone?: string;
  className: string;
  category: string;
  groupCount?: number | null;
};

export type VisitorQrData = {
  token: string;
  createdAt: string;
  expiresAt: string;
};

const CATEGORY_LABEL: Record<string, string> = {
  UMUM: "Umum",
  PELAJAR: "Pelajar",
};

export function VisitorQrSheet({
  open,
  onOpenChange,
  details,
  qr,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  details: VisitorQrDetails;
  qr: VisitorQrData | null;
}) {
  const [now, setNow] = useState<number | null>(null);
  const [qrShown, setQrShown] = useState(false);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => setQrShown(open));
    return () => window.cancelAnimationFrame(frame);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const tick = () => setNow(Date.now());
    const timeout = window.setTimeout(tick, 0);
    const interval = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
    };
  }, [open, qr?.expiresAt]);

  const createdAt = qr ? new Date(qr.createdAt).getTime() : 0;
  const expiresAt = qr ? new Date(qr.expiresAt).getTime() : 0;
  const remainingMs = qr ? Math.max(0, expiresAt - (now ?? createdAt)) : 0;
  const totalMs = Math.max(1, expiresAt - createdAt);
  const progress = Math.max(0, Math.min(1, remainingMs / totalMs));
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const expired = Boolean(qr) && remainingMs <= 0;
  const token = qr?.token ?? "FCC";

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="center"
        showCloseButton={false}
        className="max-w-[420px] rounded-[2rem] border-0 bg-white px-5 pb-6 pt-5 text-[#101633] shadow-[0_24px_70px_rgba(8,18,74,0.35)]"
      >
        <SheetHeader className="gap-0 p-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <SheetTitle className="text-xl font-extrabold tracking-tight">
                QR Absensi
              </SheetTitle>
              <SheetDescription className="mt-1 text-sm text-[#6d7994]">
                Tunjukkan ke admin saat tiba
              </SheetDescription>
            </div>
            <SheetClose
              render={
                <button
                  type="button"
                  aria-label="Tutup QR absensi"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[#2046e9]"
                />
              }
            >
              <X className="size-5" />
            </SheetClose>
          </div>
        </SheetHeader>

        <div className="mt-5 rounded-[1.75rem] border border-[#dbe4ff] bg-[#f8faff] p-4">
          <AnimatedQrCode
            value={token}
            shown={qrShown}
            size={220}
            labels={{ label: `QR absensi ${details.name || "pengunjung"}` }}
            className="mx-auto rounded-2xl"
          />
          <div className="mt-4 text-center">
            <p className="text-base font-extrabold">
              {details.name || "Visitor"}
            </p>
            <p className="mt-1 text-sm text-[#6d7994]">
              {details.className} · {CATEGORY_LABEL[details.category.toUpperCase()] ?? details.category}
            </p>
            {details.groupCount != null ? (
              <p className="mt-1 text-xs font-semibold text-[#58688b]">Group · {details.groupCount} orang</p>
            ) : null}
            {details.phone ? <p className="mt-1 text-xs text-[#7d88a0]">{details.phone}</p> : null}
            <p className="mt-2 break-all font-mono text-sm font-extrabold tracking-wider text-[#2046e9]">
              {token}
            </p>
            <div className="mx-auto mt-2 h-1.5 max-w-[200px] overflow-hidden rounded-full bg-[#dbe4ff]">
              <div
                className="h-full rounded-full bg-[#2046e9] transition-[width] duration-1000 ease-linear"
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <p className="mt-1.5 text-xs text-[#6d7994]">
              {expired ? "QR sudah kedaluwarsa" : `Berlaku ${secondsLeft} detik lagi`}
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-center">
          <span
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
              expired ? "bg-[#fff0f0] text-[#b83b3b]" : "bg-[#eef3ff] text-[#58688b]"
            }`}
          >
            <Clock className="size-4" />
            {expired ? "QR kedaluwarsa" : "Menunggu verifikasi admin"}
          </span>
        </div>

        <p className="mt-4 text-center text-xs leading-5 text-[#77839d]">
          QR berlaku 15 menit dan hanya bisa digunakan sekali. Tunjukkan kepada
          admin saat tiba.
        </p>
      </SheetContent>
    </Sheet>
  );
}
