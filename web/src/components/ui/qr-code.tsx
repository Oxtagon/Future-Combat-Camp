"use client";

import { memo } from "react";
import qrcode from "qrcode-generator";
import { cn } from "@/lib/utils";

export const QrCode = memo(function QrCode({
  value,
  label,
  level = "M",
  className,
  decorative = false,
}: {
  value: string;
  label?: string;
  level?: "L" | "M" | "Q" | "H";
  className?: string;
  decorative?: boolean;
}) {
  const qr = qrcode(0, level);
  qr.addData(value);
  qr.make();

  const count = qr.getModuleCount();
  const margin = 4;
  const dimension = count + margin * 2;
  let path = "";

  for (let row = 0; row < count; row += 1) {
    for (let column = 0; column < count; column += 1) {
      if (qr.isDark(row, column)) {
        path += `M${column + margin} ${row + margin}h1v1h-1z`;
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${dimension} ${dimension}`}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : (label ?? "QR code")}
      aria-hidden={decorative ? true : undefined}
      shapeRendering="crispEdges"
      className={cn("block w-full", className)}
    >
      <rect width={dimension} height={dimension} fill="#ffffff" />
      <path d={path} fill="#0b1a4b" />
    </svg>
  );
});
