"use client";

import type { ReactNode } from "react";
import { AlertCircle, Inbox, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

export function UserPageError({
  title = "Gagal memuat data",
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <section
      role="alert"
      className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center text-white"
    >
      <div className="w-full max-w-sm rounded-[2rem] border border-white/20 bg-white/10 p-6 shadow-[0_20px_45px_rgba(8,18,74,0.14)] backdrop-blur-sm">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-[#ff4d5f]/15 text-[#ffd6da]">
          <AlertCircle className="size-5" />
        </span>
        <h1 className="mt-4 text-lg font-extrabold tracking-tight">{title}</h1>
        <p className="mt-1.5 text-sm leading-6 text-white/80">{message}</p>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-[#2046e9] shadow-[0_10px_24px_rgba(8,18,74,0.18)] transition-transform active:translate-y-px"
          >
            <RefreshCw className="size-4" />
            Coba lagi
          </button>
        ) : null}
      </div>
    </section>
  );
}

export function UserEmptyState({
  title,
  description,
  icon,
  className,
}: {
  title: string;
  description?: string;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-[1.5rem] border border-[#dfe7f5] bg-[#f8faff] px-5 py-6 text-center",
        className,
      )}
    >
      <span className="mx-auto flex size-10 items-center justify-center rounded-full bg-[#eef3ff] text-[#2046e9]">
        {icon ?? <Inbox className="size-5" />}
      </span>
      <p className="mt-3 text-sm font-extrabold text-[#101633]">{title}</p>
      {description ? (
        <p className="mt-1 text-xs leading-5 text-[#73809c]">{description}</p>
      ) : null}
    </div>
  );
}
