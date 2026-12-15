"use client";

import type { ReactNode } from "react";
import { ChevronDown, Download, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ChartMarker } from "./ui";

export const fieldClassName =
  "h-12 w-full rounded-2xl border-0 bg-foreground/[0.04] px-4 text-sm text-foreground shadow-none outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-60";

export function PageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-end md:justify-between">
      <div className="min-w-0">
        <h2 className="text-3xl font-medium tracking-tight md:text-4xl">
          {title}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function ExportButton({ label }: { label: string }) {
  return (
    <Button
      type="button"
      variant="outline"
      disabled
      title="Unduh laporan (menunggu keputusan QD1)"
      className="h-12 rounded-full border-border bg-card px-5 text-sm font-medium"
    >
      <Download className="size-4" />
      {label}
    </Button>
  );
}

export function FilterPill({
  active,
  onClick,
  count,
  children,
}: {
  active: boolean;
  onClick: () => void;
  count?: number;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors",
        active
          ? "bg-primary text-primary-foreground"
          : "bg-foreground/[0.04] text-muted-foreground hover:bg-foreground/[0.07] hover:text-foreground",
      )}
    >
      {children}
      {count !== undefined ? (
        <span
          className={cn(
            "rounded-full px-1.5 py-0.5 text-xs leading-none",
            active ? "bg-white/15 text-primary-foreground" : "bg-card",
          )}
        >
          {count}
        </span>
      ) : null}
    </button>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
}) {
  return (
    <div className="relative min-w-0 flex-1">
      <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className={cn(fieldClassName, "pl-11")}
      />
    </div>
  );
}

export function SelectField({
  value,
  onChange,
  label,
  children,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={cn(fieldClassName, "appearance-none pr-10")}
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-sm font-medium">{label}</span>
      {children}
      {hint ? (
        <span className="mt-2 block text-xs text-muted-foreground">{hint}</span>
      ) : null}
    </label>
  );
}

export function Notice({
  tone = "success",
  children,
}: {
  tone?: "success" | "info" | "error";
  children: ReactNode;
}) {
  return (
    <p
      role="status"
      className={cn(
        "rounded-2xl px-4 py-3 text-sm",
        tone === "success" && "bg-fcc-active/10 text-fcc-active",
        tone === "info" && "bg-fcc-muaythai/10 text-fcc-muaythai",
        tone === "error" && "bg-fcc-negative/10 text-fcc-negative",
      )}
    >
      {children}
    </p>
  );
}

export function ChartLegendItem({
  color,
  label,
}: {
  color: string;
  label: string;
}) {
  return (
    <span className="flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
      <ChartMarker color={color} className="size-2.5" />
      <span className="truncate">{label}</span>
    </span>
  );
}

export function PageBottomSpace() {
  return <div className="h-32 md:h-0" aria-hidden="true" />;
}
