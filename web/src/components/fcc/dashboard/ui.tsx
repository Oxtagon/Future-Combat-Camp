"use client";

import type { ReactNode } from "react";
import { AlertCircle, ArrowDown, ArrowUp, Inbox } from "lucide-react";
import {
  ChartMarker,
  DashboardCard,
  DetailHeader,
  DetailTag,
} from "@/components/watermelon/capitalio-dashboard/components/capitalio/shared";
import { cn } from "@/lib/utils";
import { CountUp } from "@/components/unlumen-ui/count-up";

export { ChartMarker, DashboardCard, DetailHeader, DetailTag };

export type ClassKey = "boxing" | "muay-thai";

export const classStyles = {
  boxing: {
    label: "Boxing",
    text: "text-fcc-boxing",
    bg: "bg-fcc-boxing",
    color: "var(--fcc-boxing)",
    soft: "bg-fcc-boxing/10",
    border: "border-fcc-boxing/20",
  },
  "muay-thai": {
    label: "Muay Thai",
    text: "text-fcc-muaythai",
    bg: "bg-fcc-muaythai",
    color: "var(--fcc-muaythai)",
    soft: "bg-fcc-muaythai/10",
    border: "border-fcc-muaythai/20",
  },
} as const;

export function SegmentedPills<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className="inline-flex rounded-lg border border-border bg-background p-0.5 shadow-xs"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          aria-pressed={value === option.value}
          className={cn(
            "rounded-md px-3 py-1.5 text-xs font-medium transition",
            value === option.value
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function TrendChip({
  value,
  trend,
}: {
  value: number;
  trend: "up" | "down";
}) {
  const isUp = trend === "up";
  const Icon = isUp ? ArrowUp : ArrowDown;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[10px] font-semibold",
        isUp
          ? "bg-fcc-positive/10 text-fcc-positive"
          : "bg-fcc-negative/10 text-fcc-negative",
      )}
    >
      <Icon className="size-3" />
      <span className="tabular-nums">
        {isUp ? "+" : "-"}
        <CountUp to={Math.abs(value)} />%
      </span>
    </span>
  );
}

export type BadgeTone =
  | "neutral"
  | "boxing"
  | "muaythai"
  | "active"
  | "ending"
  | "inactive"
  | "income"
  | "expense"
  | "visit"
  | "dark";

const badgeTones: Record<BadgeTone, string> = {
  neutral: "border-border bg-foreground/5 text-muted-foreground",
  boxing: "border-fcc-boxing/20 bg-fcc-boxing/10 text-fcc-boxing",
  muaythai: "border-fcc-muaythai/20 bg-fcc-muaythai/10 text-fcc-muaythai",
  active: "border-fcc-active/20 bg-fcc-active/10 text-fcc-active",
  ending: "border-fcc-ending/20 bg-fcc-ending/10 text-fcc-ending",
  inactive: "border-fcc-inactive/20 bg-fcc-inactive/10 text-fcc-inactive",
  income: "border-fcc-income/20 bg-fcc-income/10 text-fcc-income",
  expense: "border-fcc-expense/20 bg-fcc-expense/10 text-fcc-expense",
  visit:
    "border-fcc-visit-general/20 bg-fcc-visit-general/10 text-fcc-visit-general",
  dark: "border-primary bg-primary text-primary-foreground",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium",
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ProgressBar({
  value,
  max = 100,
  tone = "dark",
  className,
}: {
  value: number;
  max?: number;
  tone?: "dark" | "boxing" | "muaythai" | "income" | "expense";
  className?: string;
}) {
  const percent = Math.min(100, Math.max(0, (value / max) * 100));
  const fill = {
    dark: "bg-primary",
    boxing: "bg-fcc-boxing",
    muaythai: "bg-fcc-muaythai",
    income: "bg-fcc-income",
    expense: "bg-fcc-expense",
  }[tone];

  return (
    <div
      className={cn(
        "h-2 overflow-hidden rounded-full bg-foreground/[0.07]",
        className,
      )}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <div
        className={cn("dashboard-progress-fill h-full rounded-full", fill)}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}

export function AvatarInitials({
  initials,
  classKey,
  className,
}: {
  initials: string;
  classKey?: ClassKey;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
        classKey === "boxing"
          ? "bg-fcc-boxing/10 text-fcc-boxing"
          : classKey === "muay-thai"
            ? "bg-fcc-muaythai/10 text-fcc-muaythai"
            : "bg-foreground/5 text-muted-foreground",
        className,
      )}
    >
      {initials}
    </span>
  );
}

export function IconButton({
  label,
  children,
  className,
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        "flex size-10 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition hover:text-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <DashboardCard className={cn("min-h-48 animate-pulse", className)}>
      <div className="h-4 w-24 rounded-full bg-foreground/[0.07]" />
      <div className="mt-5 h-8 w-32 rounded-full bg-foreground/[0.07]" />
      <div className="mt-3 h-3 w-48 rounded-full bg-foreground/[0.07]" />
    </DashboardCard>
  );
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-foreground/5 px-6 py-10 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-card text-muted-foreground">
        <Inbox className="size-5" />
      </span>
      <p className="mt-3 text-sm font-medium">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-xs text-muted-foreground">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export function ErrorState({
  title = "Gagal memuat data",
  description = "Coba muat ulang halaman ini.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-fcc-negative/20 bg-fcc-negative/5 px-6 py-10 text-center">
      <span className="flex size-10 items-center justify-center rounded-full bg-card text-fcc-negative">
        <AlertCircle className="size-5" />
      </span>
      <p className="mt-3 text-sm font-medium">{title}</p>
      <p className="mt-1 max-w-sm text-xs text-muted-foreground">
        {description}
      </p>
    </div>
  );
}
