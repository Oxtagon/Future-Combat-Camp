"use client";

import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { UserPageShell, UserTopBar } from "@/components/fcc/user/user-shell";
import { UserHistorySkeleton } from "@/components/fcc/user/user-page-skeletons";
import { UserEmptyState, UserPageError } from "@/components/fcc/user/user-states";
import {
  CellToCardCalendarExpansion,
  type CellToCardCalendarEvent,
  type CellToCardLegendItem,
} from "@/components/ui/cell-to-card-calendar-expansion";
import { apiGet } from "@/lib/dashboard-client";
import { parseIsoDate } from "@/lib/date";
import {
  apiDateOnly,
  attendanceStatusView,
  formatDateTimeId,
  formatTimeRange,
  type CalendarEventStatus,
  type MemberAttendanceRecord,
} from "@/lib/member";
import { cn } from "@/lib/utils";

type AttendanceFilter = "all" | "present" | "absent";

const filters: { id: AttendanceFilter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "present", label: "Hadir" },
  { id: "absent", label: "Tidak hadir" },
];

const attendanceLegend: CellToCardLegendItem[] = [
  { label: "Hadir", tone: "present" },
  { label: "Tidak hadir", tone: "absent" },
  { label: "Menunggu", tone: "not-started" },
];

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

function buildAttendanceEvents(
  records: MemberAttendanceRecord[],
  year: number,
  month: number,
): CellToCardCalendarEvent[] {
  const drafts = new Map<
    number,
    {
      titles: string[];
      descriptions: string[];
      badges: string[];
      statuses: CalendarEventStatus[];
    }
  >();

  for (const record of records) {
    const sessionDate = parseIsoDate(apiDateOnly(record.session.date));
    if (
      !sessionDate ||
      sessionDate.getFullYear() !== year ||
      sessionDate.getMonth() !== month
    ) {
      continue;
    }

    const day = sessionDate.getDate();
    const view = attendanceStatusView(record.status);
    const adminName = record.admin?.name;
    const detail =
      record.status === "APPROVED"
        ? `Disetujui${adminName ? ` oleh ${adminName}` : " admin"}`
        : record.status === "PENDING"
          ? "Menunggu verifikasi admin"
          : record.status === "REJECTED"
            ? `Ditolak${adminName ? ` oleh ${adminName}` : " admin"}`
            : "QR kedaluwarsa sebelum diverifikasi";
    const draft = drafts.get(day) ?? {
      titles: [],
      descriptions: [],
      badges: [],
      statuses: [],
    };
    draft.titles.push(
      `${record.session.class.jenis} · ${formatTimeRange(record.session.startTime, record.session.endTime)}`,
    );
    draft.descriptions.push(
      `${detail} · Dicatat ${formatDateTimeId(record.waktu)}`,
    );
    draft.badges.push(view.label);
    draft.statuses.push(view.eventStatus);
    drafts.set(day, draft);
  }

  return Array.from(drafts.entries())
    .sort(([left], [right]) => left - right)
    .map(([date, draft]) => {
      const status: CalendarEventStatus = draft.statuses.includes("present")
        ? "present"
        : draft.statuses.includes("absent")
          ? "absent"
          : "not-started";
      return {
        date,
        title: Array.from(new Set(draft.titles)).join(" + "),
        description: Array.from(new Set(draft.descriptions)).join(" · "),
        badge: Array.from(new Set(draft.badges)).join(" · "),
        status,
      };
    });
}

export default function UserHistoryPage() {
  const [filter, setFilter] = useState<AttendanceFilter>("all");
  const [records, setRecords] = useState<MemberAttendanceRecord[] | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [calendarKey, setCalendarKey] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    apiGet<MemberAttendanceRecord[]>("/api/member/attendance")
      .then((rows) => {
        if (cancelled) return;
        const loadedAt = new Date();
        setRecords(rows);
        setNow(loadedAt);
        setCalendarKey(monthKeyFromDate(loadedAt));
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Gagal memuat riwayat absensi.",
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

  if (error || !records || !now) {
    return (
      <UserPageShell>
        <UserPageError
          message={error ?? "Gagal memuat riwayat absensi."}
          onRetry={retryLoad}
        />
      </UserPageShell>
    );
  }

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

  const monthOptions = Array.from(
    new Set([
      currentMonthKey,
      ...records
        .map(monthKeyFromRecord)
        .filter((key): key is number => key !== null),
    ]),
  ).sort((a, b) => a - b);
  const activeKey =
    calendarKey !== null && monthOptions.includes(calendarKey)
      ? calendarKey
      : currentMonthKey;
  const activeIndex = monthOptions.indexOf(activeKey);
  const activeYear = Math.floor(activeKey / 12);
  const activeMonth = activeKey % 12;
  const filteredRecords = records.filter((record) =>
    matchesFilter(record, filter),
  );
  const attendanceEvents = buildAttendanceEvents(
    filteredRecords,
    activeYear,
    activeMonth,
  );
  const isCurrentMonth =
    activeYear === now.getFullYear() && activeMonth === now.getMonth();

  return (
    <UserPageShell>
      <UserTopBar title="Riwayat Absensi" />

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

      <section className="relative z-10 flex-1 rounded-t-[2.75rem] bg-white px-5 pb-28 pt-6 text-[#101633]">
        <div className="flex flex-wrap gap-2">
          {filters.map((option) => {
            const active = filter === option.id;

            return (
              <button
                key={option.id}
                type="button"
                onClick={() => setFilter(option.id)}
                aria-pressed={active}
                className={cn(
                  "rounded-full border px-4 py-2.5 text-sm font-semibold transition-colors",
                  active
                    ? "border-[#2046e9] bg-[#2046e9] text-white shadow-[0_8px_18px_rgba(32,70,233,0.22)]"
                    : "border-[#dce4f4] bg-white text-[#33405e] hover:bg-[#f8faff]",
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        {records.length === 0 ? (
          <UserEmptyState
            className="mt-5"
            icon={<CalendarDays className="size-5" />}
            title="Belum ada riwayat absensi"
            description="Riwayat akan muncul setelah kamu membuat QR absensi dan diverifikasi admin."
          />
        ) : filteredRecords.length === 0 ? (
          <UserEmptyState
            className="mt-5"
            icon={<CalendarDays className="size-5" />}
            title="Tidak ada absensi untuk filter ini"
            description="Pilih filter lain untuk melihat riwayat absensi lainnya."
          />
        ) : (
          <>
            <CellToCardCalendarExpansion
              year={activeYear}
              month={activeMonth}
              today={isCurrentMonth ? now.getDate() : undefined}
              events={attendanceEvents}
              eyebrow="Riwayat absensi"
              legend={attendanceLegend}
              legendPosition="bottom"
              onPreviousMonth={() => {
                const previous = monthOptions[activeIndex - 1];
                if (previous !== undefined) setCalendarKey(previous);
              }}
              onNextMonth={() => {
                const next = monthOptions[activeIndex + 1];
                if (next !== undefined) setCalendarKey(next);
              }}
              previousMonthDisabled={activeIndex <= 0}
              nextMonthDisabled={
                activeIndex < 0 || activeIndex >= monthOptions.length - 1
              }
              className="mt-5"
            />
            {attendanceEvents.length === 0 ? (
              <p className="mt-3 text-center text-sm text-[#6d7994]">
                Belum ada absensi pada bulan ini.
              </p>
            ) : null}
          </>
        )}
      </section>
    </UserPageShell>
  );
}
