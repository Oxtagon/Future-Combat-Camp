"use client";

import { motion } from "framer-motion";
import { Check, Clock, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Status = "PENDING" | "APPROVED" | "REJECTED";

const STEPS = ["Pendaftaran", "Verifikasi admin", "Selesai"];

export function RegistrationStepper({ status }: { status: Status }) {
  const rejected = status === "REJECTED";
  const activeIndex = status === "PENDING" ? 1 : status === "REJECTED" ? 1 : 2;

  return (
    <div className="pt-3" aria-label={`Status pendaftaran: ${status}`}>
      <div className="relative px-5">
        <div className="absolute left-9 right-9 top-3 h-1 rounded-full bg-white/25" />
        <motion.div
          className={cn("absolute left-9 top-3 h-1 rounded-full", rejected ? "bg-[#ff5b62]" : "bg-[#c9ba76]")}
          initial={{ width: 0 }}
          animate={{ width: status === "APPROVED" ? "calc(100% - 4.5rem)" : "calc(50% - 2.25rem)" }}
          transition={{ type: "spring", stiffness: 180, damping: 22 }}
        />
        <ol className="relative flex justify-between gap-2">
          {STEPS.map((label, index) => {
            const done = status === "APPROVED" ? true : index < activeIndex;
            const active = index === activeIndex && status !== "APPROVED";
            const isRejected = rejected && index === 1;
            const upcoming = !done && !active && !isRejected;
            return (
              <li key={label} className="flex w-20 flex-col items-center gap-1.5 text-center">
                <motion.span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-full text-[11px] font-extrabold ring-2",
                    done && "bg-[#c9ba76] text-[#13111b] ring-[#c9ba76]",
                    active && "bg-white text-[#13111b] ring-white",
                    isRejected && "bg-[#ff5b62] text-white ring-[#ff5b62]",
                    upcoming && "bg-white/15 text-white/80 ring-white/35",
                  )}
                  animate={active ? { scale: [1, 1.08, 1] } : { scale: 1 }}
                  transition={active ? { repeat: Infinity, duration: 1.6, ease: "easeInOut" } : undefined}
                >
                  {done ? <Check className="size-3.5" /> : isRejected ? <X className="size-3.5" /> : active ? <Clock className="size-3.5" /> : index + 1}
                </motion.span>
                <span className={cn("text-[10px] font-bold leading-tight", upcoming ? "text-white/60" : "text-white")}>
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
