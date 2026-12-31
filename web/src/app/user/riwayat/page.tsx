"use client";

import {
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { CalendarDays, ClipboardList, Eye, Flame, SlidersHorizontal } from "lucide-react";
import gsap from "gsap";
import { AnimatedDropdown } from "@/components/ui/animated-dropdown";
import { UserPageShell, UserTopBar } from "@/components/fcc/user/user-shell";
import { UserHistorySkeleton } from "@/components/fcc/user/user-page-skeletons";
import { UserEmptyState, UserPageError } from "@/components/fcc/user/user-states";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { apiGet } from "@/lib/dashboard-client";
import { formatDateLongId, MONTH_LONG, parseIsoDate } from "@/lib/date";
import {
  apiDateOnly,
  approvalStatusView,
  attendanceStatusView,
  buildSubmissionHistory,
  formatDateTimeId,
  formatTimeRange,
  type MemberAttendanceRecord,
  type MemberLeaveRequest,
  type MemberPrivateTraining,
  type MemberRenewal,
} from "@/lib/member";
import { cn } from "@/lib/utils";

type AttendanceFilter = "all" | "present" | "absent";
type HistoryTab = "attendance" | "submissions";

const tabs: { id: HistoryTab; label: string }[] = [
  { id: "attendance", label: "Riwayat absensi" },
  { id: "submissions", label: "Riwayat pengajuan" },
];

const statusToneClass = {
  pending: "bg-[#fff5dc] text-[#7a5b00]",
  approved: "bg-[#e9f9ef] text-[#176d3f]",
  rejected: "bg-[#fff1f2] text-[#b52835]",
} as const;

const noteToneClass = {
  pending: "text-[#6f7c95]",
  approved: "text-[#176d3f]",
  rejected: "text-[#b52835]",
} as const;

const filters: { id: AttendanceFilter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "present", label: "Hadir" },
  { id: "absent", label: "Tidak hadir" },
];

const attendanceStatusTone: Record<MemberAttendanceRecord["status"], string> = {
  APPROVED: "bg-[#e9f9ef] text-[#176d3f]",
  PENDING: "bg-[#fff5dc] text-[#7a5b00]",
  REJECTED: "bg-[#fff1f2] text-[#b52835]",
  EXPIRED: "bg-[#f1f4f9] text-[#5d6b85]",
};

function matchesFilter(record: MemberAttendanceRecord, filter: AttendanceFilter) {
  if (filter === "all") return true;
  if (filter === "present") return record.status === "APPROVED";
  return record.status === "REJECTED" || record.status === "EXPIRED";
}

function monthKeyFromDate(date: Date) {
  return date.getFullYear() * 12 + date.getMonth();
}

function monthKeyFromRecord(record: MemberAttendanceRecord) {
  const date = parseIsoDate(apiDateOnly(record.session.date));
  return date ? monthKeyFromDate(date) : null;
}

function attendanceDetail(record: MemberAttendanceRecord) {
  const adminName = record.admin?.name;
  if (record.status === "APPROVED") {
    return `Disetujui${adminName ? ` oleh ${adminName}` : " admin"}`;
  }
  if (record.status === "PENDING") return "Menunggu verifikasi admin";
  if (record.status === "REJECTED") {
    return `Ditolak${adminName ? ` oleh ${adminName}` : " admin"}`;
  }
  return "QR kedaluwarsa sebelum diverifikasi";
}

function DetailRow({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <span className="shrink-0 text-xs text-[#73809c]">{label}</span>
      <span className="min-w-0 break-words text-right text-sm font-semibold text-[#101633]">
        {children}
      </span>
    </div>
  );
}

function AttendanceDetailDrawer({
  record,
  onClose,
}: {
  record: MemberAttendanceRecord;
  onClose: () => void;
}) {
  const [contentEl, setContentEl] = useState<HTMLDivElement | null>(null);
  const contentRef = useCallback(
    (node: HTMLDivElement | null) => setContentEl(node),
    [],
  );

  useEffect(() => {
    if (!contentEl) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const timeline = gsap.timeline({ defaults: { ease: "power2.out" } });
      timeline
        .fromTo(
          "[data-detail-handle]",
          { y: 10, scaleX: 0.6, autoAlpha: 0 },
          { y: 0, scaleX: 1, autoAlpha: 1, duration: 0.3 },
        )
        .fromTo(
          "[data-detail-body]",
          { y: 22, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 0.42, ease: "power2.inOut" },
          "-=0.16",
        );
    }, contentEl);

    return () => ctx.revert();
  }, [contentEl]);

  useEffect(() => {
    if (!contentEl) return;
    const sheet = contentEl.closest<HTMLElement>('[data-slot="sheet-content"]');
    const handle = contentEl.querySelector<HTMLElement>(
      "[data-detail-handle]",
    );
    if (!sheet || !handle) return;

    let startY: number | null = null;
    let dragY = 0;
    let timer: number | undefined;

    const reset = () => {
      sheet.style.transition = "";
      sheet.style.transform = "";
    };

    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) return;
      startY = event.touches[0].clientY;
      dragY = 0;
      sheet.style.transition = "none";
    };

    const onTouchMove = (event: TouchEvent) => {
      if (startY === null || event.touches.length !== 1) return;
      if (event.cancelable) event.preventDefault();
      dragY = Math.max(0, event.touches[0].clientY - startY);
      sheet.style.transform = `translateY(${dragY}px)`;
    };

    const onTouchEnd = () => {
      if (startY === null) return;
      startY = null;
      if (dragY > 90) {
        sheet.style.transition = "transform 200ms cubic-bezier(0.4, 0, 1, 1)";
        sheet.style.transform = `translateY(${sheet.offsetHeight + 24}px)`;
        timer = window.setTimeout(() => {
          onClose();
          reset();
        }, 190);
      } else {
        sheet.style.transition = "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)";
        sheet.style.transform = "translateY(0px)";
        timer = window.setTimeout(reset, 210);
      }
    };

    handle.addEventListener("touchstart", onTouchStart, { passive: true });
    handle.addEventListener("touchmove", onTouchMove, { passive: false });
    handle.addEventListener("touchend", onTouchEnd);
    handle.addEventListener("touchcancel", onTouchEnd);

    return () => {
      if (timer) window.clearTimeout(timer);
      handle.removeEventListener("touchstart", onTouchStart);
      handle.removeEventListener("touchmove", onTouchMove);
      handle.removeEventListener("touchend", onTouchEnd);
      handle.removeEventListener("touchcancel", onTouchEnd);
      reset();
    };
  }, [contentEl, record, onClose]);

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent
        side="bottom"
        showCloseButton={false}
        data-lenis-prevent=""
        className="mx-auto max-h-[calc(100svh-1rem)] max-w-[480px] touch-pan-y overflow-y-auto overscroll-contain rounded-t-[2.5rem] border-0 bg-white px-5 pb-8 pt-4 text-[#101633] shadow-[0_-20px_60px_rgba(8,18,74,0.24)]"
      >
        <div ref={contentRef}>
          <SheetHeader className="gap-0 p-0">
            <div
              data-detail-handle
              className="mx-auto h-1.5 w-12 shrink-0 rounded-full bg-[#c8d4e8]"
            />
            <div className="mt-4">
              <SheetTitle className="text-xl font-extrabold tracking-tight text-[#101633]">
                Detail absensi
              </SheetTitle>
              <SheetDescription className="mt-1 text-sm text-[#6d7994]">
                {record.session.class.jenis} ·{" "}
                {formatTimeRange(
                  record.session.startTime,
                  record.session.endTime,
                )}
              </SheetDescription>
            </div>
          </SheetHeader>

          <div
            data-detail-body
            className="mt-4 divide-y divide-[#eef2fa] rounded-[1.4rem] border border-[#dfe7f5] px-4"
          >
            <DetailRow label="Status">
              <span
                className={cn(
                  "inline-block rounded-full px-3 py-1 text-xs font-bold",
                  attendanceStatusTone[record.status],
                )}
              >
                {attendanceStatusView(record.status).label}
              </span>
            </DetailRow>
            <DetailRow label="Tanggal">
              {formatDateLongId(apiDateOnly(record.session.date))}
            </DetailRow>
            <DetailRow label="Jam">
              {formatTimeRange(record.session.startTime, record.session.endTime)}
            </DetailRow>
            <DetailRow label="Kode QR">
              <span className="font-mono">{record.qrToken?.token ?? "-"}</span>
            </DetailRow>
            <DetailRow label="Dicatat">
              {formatDateTimeId(record.waktu)}
            </DetailRow>
            <DetailRow label="Keterangan">
              {attendanceDetail(record)}
            </DetailRow>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function groupAttendanceRecords(records: MemberAttendanceRecord[]) {
  const sorted = [...records].sort((left, right) => {
    const leftKey = `${apiDateOnly(left.session.date)} ${left.session.startTime}`;
    const rightKey = `${apiDateOnly(right.session.date)} ${right.session.startTime}`;
    return rightKey.localeCompare(leftKey) || right.waktu.localeCompare(left.waktu);
  });
  const groups: {
    key: string;
    label: string;
    records: MemberAttendanceRecord[];
  }[] = [];

  for (const record of sorted) {
    const date = parseIsoDate(apiDateOnly(record.session.date));
    const key = date ? `${date.getFullYear()}-${date.getMonth()}` : "unknown";
    const label = date
      ? `${MONTH_LONG[date.getMonth()]} ${date.getFullYear()}`
      : "Lainnya";
    const last = groups[groups.length - 1];
    if (last && last.key === key) {
      last.records.push(record);
    } else {
      groups.push({ key, label, records: [record] });
    }
  }

  return groups;
}

export default function UserHistoryPage() {
  const [tab, setTab] = useState<HistoryTab>("attendance");
  const [filter, setFilter] = useState<AttendanceFilter>("all");
  const [records, setRecords] = useState<MemberAttendanceRecord[] | null>(null);
  const [leaves, setLeaves] = useState<MemberLeaveRequest[] | null>(null);
  const [renewals, setRenewals] = useState<MemberRenewal[] | null>(null);
  const [privateTrainings, setPrivateTrainings] =
    useState<MemberPrivateTraining[] | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [detailRecord, setDetailRecord] = useState<MemberAttendanceRecord | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiGet<MemberAttendanceRecord[]>("/api/member/attendance"),
      apiGet<MemberLeaveRequest[]>("/api/member/leave-requests"),
      apiGet<MemberRenewal[]>("/api/member/renewals"),
      apiGet<MemberPrivateTraining[]>("/api/member/private-trainings"),
    ])
      .then(([attendanceRows, leaveRows, renewalRows, trainingRows]) => {
        if (cancelled) return;
        const loadedAt = new Date();
        setRecords(attendanceRows);
        setLeaves(leaveRows);
        setRenewals(renewalRows);
        setPrivateTrainings(trainingRows);
        setNow(loadedAt);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Gagal memuat riwayat.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function retryLoad() {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }

  if (loading) {
    return (
      <UserPageShell>
        <UserHistorySkeleton />
      </UserPageShell>
    );
  }

  if (
    error ||
    !records ||
    !leaves ||
    !renewals ||
    !privateTrainings ||
    !now
  ) {
    return (
      <UserPageShell>
        <UserPageError
          message={error ?? "Gagal memuat riwayat."}
          onRetry={retryLoad}
        />
      </UserPageShell>
    );
  }

  const submissionEntries = buildSubmissionHistory(
    leaves,
    renewals,
    privateTrainings,
  );
  const currentMonthKey = monthKeyFromDate(now);
  const monthLabel = new Intl.DateTimeFormat("id-ID", { month: "short" })
    .format(now)
    .replace(".", "");
  const monthRecords = records.filter(
    (record) => monthKeyFromRecord(record) === currentMonthKey,
  );
  const presentCount = monthRecords.filter(
    (record) => record.status === "APPROVED",
  ).length;
  const absentCount = monthRecords.filter(
    (record) => record.status === "REJECTED" || record.status === "EXPIRED",
  ).length;

  const attendanceGroups = groupAttendanceRecords(records);

  return (
    <UserPageShell>
      <UserTopBar title="Riwayat" />

      {tab === "attendance" ? (
        <section className="px-4 pb-9 pt-1">
          <div className="rounded-[2rem] border border-white/20 bg-white/10 px-2 py-5 text-white shadow-[0_20px_45px_rgba(8,18,74,0.14)] backdrop-blur-sm">
            <div className="grid grid-cols-3 divide-x divide-white/20 text-center">
              <div>
                <p className="text-4xl font-extrabold leading-none">
                  {presentCount}
                </p>
                <p className="mt-2 text-xs font-medium text-white/75">
                  Hadir ({monthLabel})
                </p>
              </div>
              <div>
                <p className="text-4xl font-extrabold leading-none">
                  {absentCount}
                </p>
                <p className="mt-2 text-xs font-medium text-white/75">
                  Tidak hadir
                </p>
              </div>
              <div>
                <p className="text-4xl font-extrabold leading-none">
                  {monthRecords.length}
                </p>
                <p className="mt-2 text-xs font-medium text-white/75">
                  Total bulan ini
                </p>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="relative z-10 flex-1 rounded-t-[2.75rem] bg-white px-5 pb-28 pt-6 text-[#101633]">
        <div className="grid grid-cols-2 gap-1 rounded-full border border-[#dce4f5] bg-[#f5f7ff] p-1">
          {tabs.map((option) => {
            const active = tab === option.id;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setTab(option.id)}
                aria-pressed={active}
                className={cn(
                  "rounded-full px-4 py-2.5 text-sm font-semibold transition-colors",
                  active
                    ? "bg-[#2046e9] text-white shadow-[0_8px_18px_rgba(32,70,233,0.22)]"
                    : "text-[#33405e] hover:bg-white",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {tab === "submissions" ? (
          submissionEntries.length === 0 ? (
            <UserEmptyState
              className="mt-5"
              icon={<ClipboardList className="size-5" />}
              title="Belum ada riwayat pengajuan"
              description="Pengajuan izin latihan, perpanjangan, dan Private Training yang kamu kirim akan tampil di sini."
            />
          ) : (
            <div className="mt-5 space-y-3">
              {submissionEntries.map((entry) => {
                const statusView = approvalStatusView(entry.status);

                return (
                  <article
                    key={entry.key}
                    className="rounded-[1.4rem] border border-[#dfe7f5] p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#2046e9]">
                          {entry.kindLabel}
                        </p>
                        <p className="mt-1 text-sm font-extrabold">
                          {entry.title}
                        </p>
                        <p className="mt-1 text-xs text-[#73809c]">
                          {entry.meta}
                        </p>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-3 py-1 text-xs font-bold",
                          statusToneClass[statusView.tone],
                        )}
                      >
                        {statusView.label}
                      </span>
                    </div>

                    {entry.detail ? (
                      <p className="mt-2 text-xs leading-5 text-[#33405e]">
                        {entry.detail}
                      </p>
                    ) : null}
                    {entry.note && entry.noteTone ? (
                      <p
                        className={cn(
                          "mt-2 text-xs leading-5",
                          noteToneClass[entry.noteTone],
                        )}
                      >
                        {entry.note}
                      </p>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )
        ) : (
          <>
            {records.length === 0 ? (
              <UserEmptyState
                className="mt-5"
                icon={<CalendarDays className="size-5" />}
                title="Belum ada riwayat absensi"
                description="Riwayat akan muncul setelah kamu membuat QR absensi dan diverifikasi admin."
              />
            ) : (
              <div className="mt-5 space-y-5">
                {attendanceGroups.map((group) => {
                  const groupRecords = group.records.filter((record) =>
                    matchesFilter(record, filter),
                  );

                  return (
                  <section key={group.key} aria-label={group.label}>
                    <div className="relative z-20 flex items-center justify-between gap-2 px-1">
                      <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#73809c]">
                        {group.label}
                      </h2>
                      <AnimatedDropdown
                        value={filter}
                        options={filters.map((option) => ({
                          value: option.id,
                          label: option.label,
                        }))}
                        placeholder="Filter"
                        onChange={(value) =>
                          setFilter(value as AttendanceFilter)
                        }
                        leadingIcon={SlidersHorizontal}
                        iconOnly
                        ariaLabel="Filter riwayat absensi"
                        triggerClassName={cn(
                          "h-8 w-8 border bg-white shadow-none transition-colors",
                          filter === "all"
                            ? "border-[#dfe7f5]"
                            : "border-[#2046e9] ring-2 ring-[#2046e9]/15",
                        )}
                        menuClassName="left-auto right-0"
                      />
                    </div>
                    {groupRecords.length === 0 ? (
                      <p className="mt-2 rounded-[1.4rem] border border-dashed border-[#dfe7f5] px-4 py-5 text-center text-xs text-[#7d88a0]">
                        Tidak ada absensi untuk filter ini.
                      </p>
                    ) : (
                      <div className="mt-2 space-y-2.5">
                      {groupRecords.map((record) => {
                        const statusView = attendanceStatusView(record.status);
                        const dateLabel = formatDateLongId(
                          apiDateOnly(record.session.date),
                        );

                        return (
                          <article
                            key={record.id}
                            className="rounded-[1.4rem] border border-[#dfe7f5] bg-white p-4"
                          >
                            <div className="flex items-start gap-3">
                              <span className="mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[#2046e9]">
                                <Flame className="size-5" strokeWidth={2} />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <p className="min-w-0 truncate text-sm font-extrabold">
                                    {record.session.class.jenis} ·{" "}
                                    {formatTimeRange(
                                      record.session.startTime,
                                      record.session.endTime,
                                    )}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => setDetailRecord(record)}
                                    aria-label={`Lihat detail absensi ${record.session.class.jenis} ${dateLabel}`}
                                    className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#f5f7ff] text-[#2046e9] transition-colors hover:bg-[#e4ecff]"
                                  >
                                    <Eye className="size-4" />
                                  </button>
                                </div>
                                <p className="mt-0.5 text-xs text-[#73809c]">
                                  {dateLabel}
                                </p>
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <span
                                    className={cn(
                                      "rounded-full px-3 py-1 text-xs font-bold",
                                      attendanceStatusTone[record.status],
                                    )}
                                  >
                                    {statusView.label}
                                  </span>
                                  <span className="text-[11px] text-[#7d88a0]">
                                    Dicatat {formatDateTimeId(record.waktu)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </article>
                        );
                      })}
                      </div>
                    )}
                  </section>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>

      {detailRecord ? (
        <AttendanceDetailDrawer
          record={detailRecord}
          onClose={() => setDetailRecord(null)}
        />
      ) : null}
    </UserPageShell>
  );
}
