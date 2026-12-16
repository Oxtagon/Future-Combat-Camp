"use client";

import Image from "next/image";
import { QrCode } from "@/components/ui/qr-code";
import { cn } from "@/lib/utils";

export function MockQr({
  className,
  label = "QR code",
  value = "FCC-DEMO",
}: {
  className?: string;
  label?: string;
  value?: string;
}) {
  return (
    <div
      role="img"
      aria-label={label}
      className={cn(
        "relative aspect-square w-full overflow-hidden rounded-xl bg-white p-3",
        className,
      )}
    >
      <QrCode
        value={value}
        level="H"
        decorative
        className="size-full rounded-lg"
      />
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <span className="rounded-xl bg-white p-1 shadow-[0_0_0_4px_#fff]">
          <Image
            src="/icon.png"
            alt=""
            width={1536}
            height={1024}
            className="h-7 w-auto"
          />
        </span>
      </span>
    </div>
  );
}
