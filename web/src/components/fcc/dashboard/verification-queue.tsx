"use client";

import { useEffect, useState } from "react";
import { Check, ChevronRight, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatDateId } from "@/lib/date";
import { renewalAmount } from "@/lib/member";
import { apiGet, apiPatchJson } from "@/lib/dashboard-client";
import { AvatarInitials, ErrorState } from "./ui";
import { Notice } from "./page-ui";
import { cn } from "@/lib/utils";

type PendingRegistration = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  birthDate: string;
  gender: string;
  category: "UMUM" | "PELAJAR";
  registeredAt: string;
  class: { id: string; jenis: string } | null;
};

type PendingRenewal = {
  id: string;
  packageMonths: number;
  status: string;
  submittedAt: string;
  member: { id: string; name: string; email: string | null; category: "UMUM" | "PELAJAR" };
  class: { id: string; jenis: string };
};

type PendingPrivateTraining = {
  id: string;
  date: string;
  time: string;
  notes: string | null;
  status: string;
  submittedAt: string;
  member: { id: string; name: string; email: string | null };
  class: { id: string; jenis: string };
};

type PendingLeaveRequest = {
  id: string;
  reason: string;
  status: string;
  submittedAt: string;
  member: { id: string; name: string; email: string | null };
  session: {
    id: string;
    date: string;
    startTime: string;
    endTime: string;
    class: { id: string; jenis: string };
  };
};

type PendingCallout = {
  id: string;
  type: "TANTANGAN" | "SPARING";
  targetType: "MEMBER" | "COACH";
  status: string;
  opponentResponse: "ACCEPTED" | "DECLINED" | null;
  opponentRespondedAt: string | null;
  opponentReason: string | null;
  createdAt: string;
  challenger: { id: string; name: string; class: { jenis: string } };
  opponent: { id: string; name: string; class: { jenis: string } } | null;
  coach: { id: string; name: string } | null;
};

type Selected =
  | { kind: "registration"; item: PendingRegistration }
  | { kind: "renewal"; item: PendingRenewal }
  | { kind: "private-training"; item: PendingPrivateTraining }
  | { kind: "leave-request"; item: PendingLeaveRequest }
  | { kind: "callout"; item: PendingCallout };

type NoticeState = { tone: "success" | "error"; text: string } | null;

// QD131: alasan penolakan default karena field alasan dihapus dari Sheet antrean.
const DEFAULT_REJECTION_REASON = "Ditolak oleh Admin";

type QueueKind = Selected["kind"];
type QueueBadgeTone = "umum" | "pelajar" | "neutral";
type QueueBadge = { label: string; tone: QueueBadgeTone };
type QueueColumn = { kind: "badge"; badge: QueueBadge } | { kind: "text"; text: string };
type QueueRowView = {
  key: string;
  open: Selected;
  initials: string;
  name: string;
  col2: string;
  col3: QueueColumn;
  dateValue: string;
  mobileSecondary: string;
  mobileBadge?: QueueBadge;
  category?: PendingRegistration["category"];
  searchText: string;
};

const QUEUE_ORDER: QueueKind[] = [
  "registration",
  "renewal",
  "private-training",
  "leave-request",
  "callout",
];

const QUEUE_TILE_LABEL: Record<QueueKind, string> = {
  registration: "Pendaftaran member",
  renewal: "Perpanjangan",
  "private-training": "Private Training",
  "leave-request": "Izin latihan",
  callout: "Callout & sparing",
};

const QUEUE_COLUMNS: Record<QueueKind, { col2: string; col3: string; date: string }> = {
  registration: { col2: "Kelas", col3: "Kategori", date: "Tanggal daftar" },
  renewal: { col2: "Kelas", col3: "Paket", date: "Tanggal pengajuan" },
  "private-training": { col2: "Kelas", col3: "Jadwal", date: "Tanggal pengajuan" },
  "leave-request": { col2: "Kelas", col3: "Sesi", date: "Tanggal pengajuan" },
  callout: { col2: "Lawan", col3: "Jenis", date: "Tanggal pengajuan" },
};

const QUEUE_BADGE_STYLES: Record<QueueBadgeTone, string> = {
  umum: "bg-[#fdf2d8] text-[#8a5a10]",
  pelajar: "bg-[#e7f0ff] text-[#2f62e0]",
  neutral: "bg-foreground/[0.06] text-foreground/75",
};

const KIND_TITLE: Record<Selected["kind"], string> = {
  registration: "Pendaftaran member",
  renewal: "Perpanjangan membership",
  "private-training": "Private Training",
  "leave-request": "Izin latihan",
  callout: "Callout",
};

const CALLOUT_TYPE_LABEL: Record<PendingCallout["type"], string> = {
  TANTANGAN: "Tantangan",
  SPARING: "Sparing",
};

const CATEGORY_LABEL: Record<PendingRegistration["category"], string> = {
  UMUM: "Umum",
  PELAJAR: "Pelajar",
};

const GENDER_LABEL: Record<string, string> = {
  "laki-laki": "Laki-laki",
  perempuan: "Perempuan",
};

function initials(name: string) {
  return (
    name
      .split(/\s+/)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "M"
  );
}

function dateLabel(value: string) {
  return formatDateId(new Date(value));
}

function relativeDayLabel(value: string) {
  const target = new Date(value);
  if (Number.isNaN(target.getTime())) return "";
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  const days = Math.round((startOfToday - startOfTarget) / 86_400_000);
  if (days <= 0) return "hari ini";
  if (days === 1) return "1 hari lalu";
  return `${days} hari lalu`;
}

function indonesianList(items: string[]) {
  if (items.length <= 1) return items[0] ?? "";
  if (items.length === 2) return `${items[0]} serta ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, serta ${items[items.length - 1]}`;
}

function nameOf(selected: Selected) {
  if (selected.kind === "registration") return selected.item.name;
  if (selected.kind === "callout") return selected.item.challenger.name;
  return selected.item.member.name;
}

export function VerificationQueueSection() {
  const [registrations, setRegistrations] = useState<PendingRegistration[]>([]);
  const [renewals, setRenewals] = useState<PendingRenewal[]>([]);
  const [trainings, setTrainings] = useState<PendingPrivateTraining[]>([]);
  const [leaves, setLeaves] = useState<PendingLeaveRequest[]>([]);
  const [callouts, setCallouts] = useState<PendingCallout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const [formNotice, setFormNotice] = useState<NoticeState>(null);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedKind, setSelectedKind] = useState<QueueKind | null>(null);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"ALL" | PendingRegistration["category"]>("ALL");

  useEffect(() => {
    let active = true;
    Promise.all([
      apiGet<PendingRegistration[]>(`/api/admin/members?status=PENDING`),
      apiGet<PendingRenewal[]>(`/api/admin/renewals`),
      apiGet<PendingPrivateTraining[]>(`/api/admin/private-trainings`),
      apiGet<PendingLeaveRequest[]>(`/api/admin/leave-requests`),
      apiGet<PendingCallout[]>(`/api/admin/callouts`),
    ])
      .then(([members, renewalRows, trainingRows, leaveRows, calloutRows]) => {
        if (!active) return;
        setRegistrations(members);
        setRenewals(renewalRows.filter((row) => row.status === "PENDING"));
        setTrainings(trainingRows.filter((row) => row.status === "PENDING"));
        setLeaves(leaveRows.filter((row) => row.status === "PENDING"));
        setCallouts(calloutRows.filter((row) => row.status === "PENDING_ADMIN"));
        setError(null);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat antrean verifikasi.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  function reload() {
    setLoading(true);
    setError(null);
    setNotice(null);
    setReloadKey((key) => key + 1);
  }

  function openItem(next: Selected) {
    setSelected(next);
    setFormNotice(null);
  }

  function selectKind(kind: QueueKind) {
    setSelectedKind(kind);
    setQuery("");
    setCategoryFilter("ALL");
  }

  async function decide(decision: "APPROVED" | "REJECTED") {
    if (!selected || busy) return;

    const body: Record<string, unknown> =
      decision === "REJECTED"
        ? { decision, reason: DEFAULT_REJECTION_REASON }
        : { decision };

    const endpoint =
      selected.kind === "registration"
        ? `/api/admin/members/${selected.item.id}`
        : selected.kind === "renewal"
          ? `/api/admin/renewals/${selected.item.id}`
          : selected.kind === "private-training"
            ? `/api/admin/private-trainings/${selected.item.id}`
            : selected.kind === "leave-request"
              ? `/api/admin/leave-requests/${selected.item.id}`
              : `/api/admin/callouts/${selected.item.id}`;

    setBusy(true);
    setFormNotice(null);
    try {
      await apiPatchJson(endpoint, body);
      const kind = KIND_TITLE[selected.kind];
      const who = nameOf(selected);
      setSelected(null);
      setNotice({
        tone: "success",
        text: `${kind} ${who} ${decision === "APPROVED" ? "disetujui" : "ditolak"}.`,
      });
      setReloadKey((key) => key + 1);
    } catch (err) {
      setFormNotice({
        tone: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan keputusan.",
      });
    } finally {
      setBusy(false);
    }
  }

  const registrationRows: QueueRowView[] = registrations.map((item) => {
    const classLabel = item.class?.jenis ?? "—";
    const badge: QueueBadge = {
      label: CATEGORY_LABEL[item.category],
      tone: item.category === "PELAJAR" ? "pelajar" : "umum",
    };
    return {
      key: item.id,
      open: { kind: "registration", item },
      initials: initials(item.name),
      name: item.name,
      col2: classLabel,
      col3: { kind: "badge", badge },
      dateValue: item.registeredAt,
      mobileSecondary: classLabel,
      mobileBadge: badge,
      category: item.category,
      searchText: `${item.name} ${classLabel}`.toLowerCase(),
    };
  });

  const renewalRows: QueueRowView[] = renewals.map((item) => {
    const classLabel = item.class.jenis;
    const badge: QueueBadge = {
      label: `${item.packageMonths} bulan`,
      tone: "neutral",
    };
    return {
      key: item.id,
      open: { kind: "renewal", item },
      initials: initials(item.member.name),
      name: item.member.name,
      col2: classLabel,
      col3: { kind: "badge", badge },
      dateValue: item.submittedAt,
      mobileSecondary: classLabel,
      mobileBadge: badge,
      searchText: `${item.member.name} ${classLabel}`.toLowerCase(),
    };
  });

  const trainingRows: QueueRowView[] = trainings.map((item) => {
    const classLabel = item.class.jenis;
    const schedule = `${dateLabel(item.date)} · ${item.time}`;
    return {
      key: item.id,
      open: { kind: "private-training", item },
      initials: initials(item.member.name),
      name: item.member.name,
      col2: classLabel,
      col3: { kind: "text", text: schedule },
      dateValue: item.submittedAt,
      mobileSecondary: `${classLabel} · ${schedule}`,
      searchText: `${item.member.name} ${classLabel}`.toLowerCase(),
    };
  });

  const leaveRows: QueueRowView[] = leaves.map((item) => {
    const classLabel = item.session.class.jenis;
    const sessionLabel = `${dateLabel(item.session.date)} · ${item.session.startTime}–${item.session.endTime}`;
    return {
      key: item.id,
      open: { kind: "leave-request", item },
      initials: initials(item.member.name),
      name: item.member.name,
      col2: classLabel,
      col3: { kind: "text", text: sessionLabel },
      dateValue: item.submittedAt,
      mobileSecondary: `${classLabel} · ${sessionLabel}`,
      searchText: `${item.member.name} ${classLabel}`.toLowerCase(),
    };
  });

  const calloutRows: QueueRowView[] = callouts.map((item) => {
    const targetName = item.coach?.name ?? item.opponent?.name ?? "—";
    const targetLabel = item.coach
      ? `${item.coach.name} · Coach`
      : item.opponent
        ? `${item.opponent.name} · ${item.opponent.class.jenis}`
        : "—";
    const badge: QueueBadge = {
      label: `${CALLOUT_TYPE_LABEL[item.type]} · ${item.targetType === "COACH" ? "Coach" : "Member"}`,
      tone: "neutral",
    };
    return {
      key: item.id,
      open: { kind: "callout", item },
      initials: initials(item.challenger.name),
      name: item.challenger.name,
      col2: targetLabel,
      col3: { kind: "badge", badge },
      dateValue: item.createdAt,
      mobileSecondary: `${item.challenger.class.jenis} → ${targetLabel}`,
      mobileBadge: badge,
      searchText: `${item.challenger.name} ${item.challenger.class.jenis} ${targetName} ${targetLabel}`.toLowerCase(),
    };
  });

  const rowsByKind: Record<QueueKind, QueueRowView[]> = {
    registration: registrationRows,
    renewal: renewalRows,
    "private-training": trainingRows,
    "leave-request": leaveRows,
    callout: calloutRows,
  };

  const countByKind: Record<QueueKind, number> = {
    registration: registrations.length,
    renewal: renewals.length,
    "private-training": trainings.length,
    "leave-request": leaves.length,
    callout: callouts.length,
  };

  const total = QUEUE_ORDER.reduce((sum, kind) => sum + countByKind[kind], 0);
  const firstNonEmptyKind =
    QUEUE_ORDER.find((kind) => countByKind[kind] > 0) ?? "registration";
  const activeKind = selectedKind ?? firstNonEmptyKind;
  const activeRows = rowsByKind[activeKind];
  const normalizedQuery = query.trim().toLowerCase();
  const searchedRows = normalizedQuery
    ? activeRows.filter((row) => row.searchText.includes(normalizedQuery))
    : activeRows;
  const categoryRows = activeKind === "registration" ? searchedRows : [];
  const categoryCounts = {
    ALL: categoryRows.length,
    UMUM: categoryRows.filter((row) => row.category === "UMUM").length,
    PELAJAR: categoryRows.filter((row) => row.category === "PELAJAR").length,
  };
  const visibleRows =
    activeKind === "registration" && categoryFilter !== "ALL"
      ? searchedRows.filter((row) => row.category === categoryFilter)
      : searchedRows;
  const columns = QUEUE_COLUMNS[activeKind];
  const hasActiveFilter =
    normalizedQuery.length > 0 ||
    (activeKind === "registration" && categoryFilter !== "ALL");
  const otherEmptyNames = QUEUE_ORDER.filter(
    (kind) => kind !== activeKind && countByKind[kind] === 0,
  ).map((kind) => QUEUE_TILE_LABEL[kind]);
  const registrationTotal =
    selected?.kind === "registration"
      ? renewalAmount(selected.item.category, 1)
      : 0;
  const renewalTotal =
    selected?.kind === "renewal"
      ? renewalAmount(selected.item.member.category, selected.item.packageMonths)
      : 0;

  return (
    <>
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-[28px] font-semibold leading-tight tracking-tight md:text-[32px]">
              Antrean verifikasi
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {loading && total === 0
                ? "Memuat antrean verifikasi..."
                : `${total} pengajuan menunggu ditinjau`}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={reload}
            disabled={loading}
            aria-label="Muat ulang"
            className="h-11 w-11 shrink-0 rounded-xl border-border bg-card p-0 text-sm font-semibold shadow-none hover:bg-foreground/[0.03] sm:w-auto sm:px-4"
          >
            <RefreshCw className={cn("size-4", loading && "animate-spin")} />
            <span className="hidden sm:inline">Muat ulang</span>
          </Button>
        </div>

        {notice ? (
          <div
            role="status"
            className={cn(
              "flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-sm font-medium md:px-5",
              notice.tone === "success"
                ? "border-[#14624f]/15 bg-[#e3f3ec] text-[#14624f]"
                : "border-fcc-negative/20 bg-fcc-negative/10 text-fcc-negative",
            )}
          >
            {notice.tone === "success" ? (
              <Check className="size-4 shrink-0" strokeWidth={2.5} />
            ) : null}
            <span className="min-w-0 flex-1">{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              aria-label="Tutup notifikasi"
              className="-mr-1 flex size-8 shrink-0 items-center justify-center rounded-lg opacity-70 transition hover:bg-black/5 hover:opacity-100"
            >
              <X className="size-4" />
            </button>
          </div>
        ) : null}

        {loading ? (
          <>
            <div className="grid grid-flow-row-dense grid-cols-2 gap-3 lg:grid-cols-5">
              {QUEUE_ORDER.map((kind, index) => (
                <div
                  key={kind}
                  className={cn(
                    "animate-pulse rounded-2xl border border-border/70 bg-card",
                    index === 0
                      ? "col-span-2 h-[72px] lg:col-span-1 lg:h-[100px]"
                      : "h-[56px] lg:h-[100px]",
                  )}
                />
              ))}
            </div>
            <div className="rounded-3xl border border-border/70 bg-card p-6">
              <div className="h-6 w-48 animate-pulse rounded-full bg-muted" />
              <div className="mt-6 space-y-3">
                {[0, 1, 2].map((row) => (
                  <div key={row} className="h-16 animate-pulse rounded-xl bg-muted" />
                ))}
              </div>
            </div>
          </>
        ) : error ? (
          <div className="rounded-3xl border border-border/70 bg-card p-5 md:p-6">
            <ErrorState title={error} description="Tekan Muat ulang untuk mencoba lagi." />
          </div>
        ) : (
          <>
            <div className="grid grid-flow-row-dense grid-cols-2 gap-3 lg:grid-cols-5">
              {QUEUE_ORDER.map((kind) => {
                const isActive = activeKind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => selectKind(kind)}
                    aria-pressed={isActive}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-2xl border px-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 lg:flex-col lg:items-start lg:justify-between lg:px-6 lg:py-5",
                      isActive
                        ? "col-span-2 border-[#2563eb] bg-[#2563eb] text-white lg:col-span-1"
                        : "border-border/70 bg-card text-foreground hover:border-border",
                      isActive ? "h-[72px] lg:h-[100px]" : "h-[56px] lg:h-[100px]",
                    )}
                  >
                    <span
                      className={cn(
                        "min-w-0 text-[13px] font-medium leading-tight",
                        isActive
                          ? "text-[15px] text-white lg:text-[13px]"
                          : "text-muted-foreground",
                      )}
                    >
                      {QUEUE_TILE_LABEL[kind]}
                    </span>
                    <span
                      className={cn(
                        "shrink-0 font-semibold tabular-nums leading-none",
                        isActive
                          ? "text-[26px] text-white lg:text-[32px]"
                          : "text-xl text-foreground/70 lg:text-[30px]",
                      )}
                    >
                      {countByKind[kind]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="min-w-0 lg:overflow-hidden lg:rounded-3xl lg:border lg:border-border/70 lg:bg-card">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:px-6 lg:py-6">
                <div className="order-1 flex flex-col gap-3 lg:order-2 lg:flex-row lg:items-center">
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    aria-label="Cari nama atau kelas"
                    placeholder="Cari nama atau kelas"
                    className="h-12 w-full rounded-xl border border-border bg-white px-4 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40 lg:w-[310px]"
                  />
                  {activeKind === "registration" ? (
                    <div
                      className="flex flex-wrap items-center gap-2"
                      role="group"
                      aria-label="Filter kategori pendaftaran"
                    >
                      {(
                        [
                          { value: "ALL", label: "Semua" },
                          { value: "UMUM", label: "Umum" },
                          { value: "PELAJAR", label: "Pelajar" },
                        ] as const
                      ).map((option) => {
                        const isSelected = categoryFilter === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => setCategoryFilter(option.value)}
                            aria-pressed={isSelected}
                            className={cn(
                              "inline-flex h-10 items-center justify-center rounded-xl border px-4 text-[13px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 lg:h-12 lg:text-sm",
                              isSelected
                                ? "border-[#0f172a] bg-[#0f172a] text-white"
                                : "border-border bg-white text-foreground/80 hover:bg-foreground/[0.03]",
                            )}
                          >
                            {option.label} ({categoryCounts[option.value]})
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
                <h3 className="order-2 text-xl font-semibold tracking-tight lg:order-1 lg:text-2xl">
                  {KIND_TITLE[activeKind]}
                </h3>
              </div>

              {visibleRows.length === 0 ? (
                <div className="lg:px-6 lg:pb-6">
                  <div className="rounded-2xl border border-dashed border-border bg-white px-6 py-10 text-center lg:bg-foreground/[0.02]">
                    <p className="text-sm font-medium">
                      {hasActiveFilter
                        ? "Tidak ada pengajuan yang cocok"
                        : "Tidak ada pengajuan menunggu"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {hasActiveFilter
                        ? "Coba ubah kata kunci atau filter kategori."
                        : "Semua pengajuan pada kategori ini sudah diputuskan."}
                    </p>
                  </div>
                </div>
              ) : (
                <>
                  <div className="hidden lg:block">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="border-y border-border/60 bg-[#f9fafb] text-xs font-semibold text-muted-foreground">
                          <th className="px-6 py-3.5 font-semibold">Nama</th>
                          <th className="px-6 py-3.5 font-semibold">{columns.col2}</th>
                          <th className="px-6 py-3.5 font-semibold">{columns.col3}</th>
                          <th className="px-6 py-3.5 font-semibold">{columns.date}</th>
                          <th className="px-6 py-3.5 text-right font-semibold">
                            <span className="sr-only">Aksi</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleRows.map((row) => (
                          <tr key={row.key} className="border-b border-border/50 last:border-0">
                            <td className="px-6 py-5">
                              <div className="flex items-center gap-4">
                                <AvatarInitials
                                  initials={row.initials}
                                  className="size-10 bg-[#eef0f2] text-xs font-semibold text-[#4b5563]"
                                />
                                <span className="text-sm font-semibold text-foreground">
                                  {row.name}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-5 text-sm text-muted-foreground">
                              {row.col2}
                            </td>
                            <td className="px-6 py-5">
                              {row.col3.kind === "badge" ? (
                                <QueueBadgeChip badge={row.col3.badge} />
                              ) : (
                                <span className="text-sm text-muted-foreground">
                                  {row.col3.text}
                                </span>
                              )}
                            </td>
                            <td className="whitespace-nowrap px-6 py-5">
                              <div className="flex flex-col gap-0.5">
                                <span className="text-sm font-medium text-foreground">
                                  {dateLabel(row.dateValue)}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {relativeDayLabel(row.dateValue)}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-5 text-right">
                              <Button
                                type="button"
                                variant="outline"
                                onClick={() => openItem(row.open)}
                                aria-label={`Tinjau ${row.name}`}
                                className="h-12 w-[124px] rounded-xl border-[#2563eb]/50 bg-white text-sm font-semibold text-[#2563eb] shadow-none hover:bg-[#2563eb]/5 hover:text-[#2563eb]"
                              >
                                Tinjau
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <ul className="mt-1 grid gap-3 lg:hidden">
                    {visibleRows.map((row) => (
                      <li key={row.key}>
                        <button
                          type="button"
                          onClick={() => openItem(row.open)}
                          className="flex w-full items-center gap-3 rounded-2xl border border-border/70 bg-white p-4 text-left transition-colors hover:bg-foreground/[0.02] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
                        >
                          <AvatarInitials
                            initials={row.initials}
                            className="size-11 bg-[#eef0f2] text-xs font-semibold text-[#4b5563]"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[15px] font-semibold text-foreground">
                              {row.name}
                            </span>
                            <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                              {row.mobileSecondary}
                            </span>
                            <span className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                              {row.mobileBadge ? (
                                <QueueBadgeChip badge={row.mobileBadge} />
                              ) : null}
                              <span className="whitespace-nowrap">
                                {dateLabel(row.dateValue)} ·{" "}
                                {relativeDayLabel(row.dateValue)}
                              </span>
                            </span>
                          </span>
                          <ChevronRight
                            className="size-5 shrink-0 text-muted-foreground/70"
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            {otherEmptyNames.length > 0 ? (
              <p className="text-sm text-muted-foreground">
                {indonesianList(otherEmptyNames)}: tidak ada pengajuan menunggu.
              </p>
            ) : null}
          </>
        )}
      </div>

      <Sheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open && !busy) setSelected(null);
        }}
      >
        <SheetContent
          side="bottom"
          className="mx-auto max-h-[calc(100svh-2rem)] w-full max-w-[480px] overflow-y-auto overscroll-contain rounded-t-[2rem] border-0 bg-white px-5 pb-8 pt-5"
        >
          {selected ? (
            <>
              <SheetHeader className="shrink-0 gap-0 p-0">
                <SheetTitle className="text-xl font-medium">
                  {KIND_TITLE[selected.kind]}
                </SheetTitle>
                <SheetDescription className="mt-1 text-sm text-muted-foreground">
                  Tinjau data lalu setujui atau tolak pengajuan.
                </SheetDescription>
              </SheetHeader>

              <dl className="mt-4 shrink-0 space-y-2 text-sm">
                {selected.kind === "registration" ? (
                  <>
                    <DetailRow label="Nama" value={selected.item.name} />
                    <DetailRow label="Email" value={selected.item.email ?? "—"} />
                    <DetailRow label="Telepon" value={selected.item.phone ?? "—"} />
                    <DetailRow label="Kelas" value={selected.item.class?.jenis ?? "—"} />
                    <DetailRow label="Kategori" value={CATEGORY_LABEL[selected.item.category]} />
                    <DetailRow
                      label="Tanggal lahir"
                      value={dateLabel(selected.item.birthDate)}
                    />
                    <DetailRow
                      label="Jenis kelamin"
                      value={GENDER_LABEL[selected.item.gender] ?? selected.item.gender}
                    />
                    <DetailRow label="Terdaftar" value={dateLabel(selected.item.registeredAt)} />
                  </>
                ) : selected.kind === "renewal" ? (
                  <>
                    <DetailRow label="Member" value={selected.item.member.name} />
                    <DetailRow label="Email" value={selected.item.member.email ?? "—"} />
                    <DetailRow label="Kelas" value={selected.item.class.jenis} />
                    <DetailRow label="Paket" value={`${selected.item.packageMonths} bulan`} />
                    <DetailRow label="Diajukan" value={dateLabel(selected.item.submittedAt)} />
                  </>
                ) : selected.kind === "leave-request" ? (
                  <>
                    <DetailRow label="Member" value={selected.item.member.name} />
                    <DetailRow label="Email" value={selected.item.member.email ?? "—"} />
                    <DetailRow label="Kelas" value={selected.item.session.class.jenis} />
                    <DetailRow
                      label="Sesi"
                      value={`${dateLabel(selected.item.session.date)} · ${selected.item.session.startTime}–${selected.item.session.endTime}`}
                    />
                    <DetailRow label="Alasan izin" value={selected.item.reason} />
                    <DetailRow label="Diajukan" value={dateLabel(selected.item.submittedAt)} />
                  </>
                ) : selected.kind === "callout" ? (
                  <>
                    <DetailRow
                      label="Penantang"
                      value={`${selected.item.challenger.name} · ${selected.item.challenger.class.jenis}`}
                    />
                    <DetailRow
                      label="Lawan"
                      value={
                        selected.item.coach
                          ? `${selected.item.coach.name} · Coach`
                          : selected.item.opponent
                            ? `${selected.item.opponent.name} · ${selected.item.opponent.class.jenis}`
                            : "—"
                      }
                    />
                    <DetailRow
                      label="Jenis"
                      value={`${CALLOUT_TYPE_LABEL[selected.item.type]} · ${selected.item.targetType === "COACH" ? "Coach" : "Member"}`}
                    />
                    <DetailRow
                      label="Respons lawan"
                      value={
                        selected.item.targetType === "COACH"
                          ? "Langsung ke admin"
                          : selected.item.opponentResponse === "ACCEPTED"
                            ? `Setuju · ${selected.item.opponentRespondedAt ? dateLabel(selected.item.opponentRespondedAt) : "—"}`
                            : selected.item.opponentResponse === "DECLINED"
                              ? `Tidak setuju · ${selected.item.opponentRespondedAt ? dateLabel(selected.item.opponentRespondedAt) : "—"}`
                              : "Belum direspons"
                      }
                    />
                    {selected.item.opponentReason ? (
                      <DetailRow
                        label="Alasan lawan"
                        value={selected.item.opponentReason}
                      />
                    ) : null}
                    <DetailRow label="Diajukan" value={dateLabel(selected.item.createdAt)} />
                  </>
                ) : (
                  <>
                    <DetailRow label="Member" value={selected.item.member.name} />
                    <DetailRow label="Email" value={selected.item.member.email ?? "—"} />
                    <DetailRow label="Kelas" value={selected.item.class.jenis} />
                    <DetailRow
                      label="Tanggal"
                      value={`${dateLabel(selected.item.date)} · ${selected.item.time}`}
                    />
                    <DetailRow label="Catatan" value={selected.item.notes ?? "—"} />
                    <DetailRow label="Diajukan" value={dateLabel(selected.item.submittedAt)} />
                  </>
                )}
              </dl>

              <div className="mt-4 shrink-0 space-y-3">
                {selected.kind === "registration" ? (
                  <p className="rounded-xl border border-border/60 bg-muted/30 p-3 text-right text-sm font-bold text-foreground">
                    Rp {registrationTotal.toLocaleString("id-ID")}
                  </p>
                ) : null}
                {selected.kind === "renewal" ? (
                  <p className="rounded-xl border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
                    Nominal otomatis:{" "}
                    <span className="font-medium text-foreground">
                      Rp {renewalTotal.toLocaleString("id-ID")}
                    </span>{" "}
                    · Tunai di camp. Keuangan dan masa aktif member diperbarui saat disetujui.
                  </p>
                ) : null}
                {selected.kind === "leave-request" ? (
                  <p className="rounded-xl border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
                    Izin disetujui hanya menandai sesi di kalender member. Tidak
                    mengubah absensi, kuota, atau membership.
                  </p>
                ) : null}
                {selected.kind === "callout" ? (
                  <p className="rounded-xl border border-border/60 bg-muted/30 p-3 text-xs text-muted-foreground">
                    Callout member masuk antrean admin setelah lawan menjawab
                    setuju atau tidak; callout ke coach langsung masuk antrean.
                    Keputusan dikirim sebagai notifikasi ke member terkait.
                  </p>
                ) : null}
                {formNotice ? <Notice tone={formNotice.tone}>{formNotice.text}</Notice> : null}

                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() => void decide("APPROVED")}
                    className="h-12 w-full shrink-0 rounded-full text-sm font-medium"
                  >
                    {busy ? "Memproses..." : "Setujui"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void decide("REJECTED")}
                    className="h-12 w-full shrink-0 rounded-full border-border bg-card text-sm font-medium"
                  >
                    Tolak
                  </Button>
                </div>
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  );
}

function QueueBadgeChip({ badge }: { badge: QueueBadge }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-semibold leading-none",
        QUEUE_BADGE_STYLES[badge.tone],
      )}
    >
      {badge.label}
    </span>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/40 pb-2 last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium break-words">{value}</dd>
    </div>
  );
}
