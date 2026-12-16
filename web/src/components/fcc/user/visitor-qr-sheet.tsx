"use client";

import { Clock, X } from "lucide-react";
import { MockQr } from "@/components/fcc/user/mock-qr";
import { useRotatingCode } from "@/hooks/use-rotating-code";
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
  phone: string;
  birthDate: string;
  gender: string;
  className: string;
  category: string;
};

export function VisitorQrSheet({
  open,
  onOpenChange,
  details,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  details: VisitorQrDetails;
}) {
  const { code, secondsLeft, progress } = useRotatingCode(
    "VIS-8Y4Z2L",
    open,
  );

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
          <MockQr
            value={code}
            className="mx-auto max-w-[220px] rounded-2xl"
            label={`QR absensi ${details.name || "pengunjung"}`}
          />
          <div className="mt-4 text-center">
            <p className="text-base font-extrabold">
              {details.name || "Visitor"}
            </p>
            <p className="mt-1 text-sm text-[#6d7994]">
              {details.className} · {details.category}
            </p>
            <p className="mt-1 text-xs text-[#7d88a0]">{details.phone}</p>
            <p className="mt-2 break-all font-mono text-sm font-extrabold tracking-wider text-[#2046e9]">
              {code}
            </p>
            <div className="mx-auto mt-2 h-1.5 max-w-[200px] overflow-hidden rounded-full bg-[#dbe4ff]">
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

        <div className="mt-5 flex justify-center">
          <span className="flex items-center gap-2 rounded-full bg-[#eef3ff] px-4 py-2 text-sm font-semibold text-[#58688b]">
            <Clock className="size-4" />
            Menunggu verifikasi admin
          </span>
        </div>

        <p className="mt-4 text-center text-xs leading-5 text-[#77839d]">
          QR contoh dengan kode unik yang berganti setiap 1 menit. Verifikasi
          dan masa berlaku QR menyusul.
        </p>
      </SheetContent>
    </Sheet>
  );
}
