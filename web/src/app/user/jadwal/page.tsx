"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, CalendarDays, ChevronRight } from "lucide-react";
import { UserPageShell, UserTopBar } from "@/components/fcc/user/user-shell";
import { UserScheduleSkeleton } from "@/components/fcc/user/user-page-skeletons";
import { UserEmptyState, UserPageError } from "@/components/fcc/user/user-states";
import {
  CellToCardCalendarExpansion,
  type CellToCardCalendarEvent,
} from "@/components/ui/cell-to-card-calendar-expansion";
import { apiGet } from "@/lib/dashboard-client";
import { formatDateLongId, parseIsoDate, toIsoDate } from "@/lib/date";
import {
  apiDateOnly,
  formatTimeRange,
  getScheduleChangesForClass,
  uniqueSessionTimes,
  upcomingWeekdayLabels,
  type CalendarEventStatus,
  type MemberProfile,
  type MemberScheduleResponse,
} from "@/lib/member";

type ScheduleData = {
  profile: MemberProfile;
  schedule: MemberScheduleResponse;
};

function uniqueStrings(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

function buildScheduleEvents(
  schedule: MemberScheduleResponse,
  classId: string,
  className: string,
  year: number,
  month: number,
  todayIso: string,
): CellToCardCalendarEvent[] {
  const changes = getScheduleChangesForClass(schedule);
  const replacementIds = new Set(
    changes
      .filter(
        (row) =>
          row.change.type === "PINDAH_JADWAL" && row.change.replacementSession,
      )
      .map((row) => row.change.replacementSession?.id)
      .filter((id): id is string => Boolean(id)),
  );
  const eventsByDay = new Map<number, CellToCardCalendarEvent[]>();

  function pushEvent(event: CellToCardCalendarEvent) {
    const current = eventsByDay.get(event.date) ?? [];
    current.push(event);
    eventsByDay.set(event.date, current);
  }

  for (const session of schedule.sessions) {
    if (session.classId !== classId || replacementIds.has(session.id)) continue;
    const dateOnly = apiDateOnly(session.date);
    const date = parseIsoDate(dateOnly);
    if (!date || date.getFullYear() !== year || date.getMonth() !== month) {
      continue;
    }

    const day = date.getDate();
    const timeRange = formatTimeRange(session.startTime, session.endTime);
    const change = session.scheduleChange;

    if (change?.type === "LIBUR" || session.status === "CANCELLED") {
      const isHoliday = change?.type === "LIBUR";
      pushEvent({
        date: day,
        title: `${className} · ${isHoliday ? "LIBUR" : "Dibatalkan"}`,
        description: `${timeRange} · ${
          isHoliday ? "Sesi libur" : "Sesi dibatalkan"
        }. Alasan: ${change?.reason ?? "Dibatalkan admin"}.`,
        badge: isHoliday ? "LIBUR" : "Dibatalkan",
        status: "absent",
        weekLabel: "Perubahan jadwal",
      });
      continue;
    }

    if (change?.type === "PINDAH_JADWAL") {
      const replacement = change.replacementSession;
      const replacementText = replacement
        ? `${formatDateLongId(apiDateOnly(replacement.date))} · ${formatTimeRange(replacement.startTime, replacement.endTime)} (${replacement.class.jenis})`
        : "sesi pengganti";
      pushEvent({
        date: day,
        title: `${className} · PINDAH JADWAL`,
        description: `${timeRange} dipindah ke ${replacementText}. Alasan: ${change.reason}.`,
        badge: "PINDAH JADWAL",
        status: dateOnly < todayIso ? "present" : "upcoming",
        weekLabel: "Perubahan jadwal",
      });
      continue;
    }

    const status: CalendarEventStatus =
      dateOnly === todayIso
        ? "today"
        : dateOnly > todayIso
          ? "upcoming"
          : "present";
    pushEvent({
      date: day,
      title: className,
      description: timeRange,
      badge:
        status === "today"
          ? "Hari ini"
          : status === "upcoming"
            ? "Akan datang"
            : "Selesai",
      status,
      weekLabel: "Jadwal kelas",
      action:
        status === "today" ? { href: "/user", label: "Absen" } : undefined,
    });
  }

  for (const { change, originalSession } of changes) {
    if (change.type !== "PINDAH_JADWAL" || !change.replacementSession) continue;
    const replacement = change.replacementSession;
    const replacementDateOnly = apiDateOnly(replacement.date);
    const replacementDate = parseIsoDate(replacementDateOnly);
    if (
      !replacementDate ||
      replacementDate.getFullYear() !== year ||
      replacementDate.getMonth() !== month
    ) {
      continue;
    }

    const status: CalendarEventStatus =
      replacementDateOnly === todayIso
        ? "today"
        : replacementDateOnly > todayIso
          ? "upcoming"
          : "present";
    pushEvent({
      date: replacementDate.getDate(),
      title: `${replacement.class.jenis} · Sesi Pengganti`,
      description: `${formatTimeRange(replacement.startTime, replacement.endTime)} · Pengganti ${className} dari ${formatDateLongId(apiDateOnly(originalSession.date))}. Alasan: ${change.reason}.`,
      badge: "Pengganti",
      status,
      weekLabel: "Jadwal pengganti",
      action:
        status === "today" && replacement.classId === classId
          ? { href: "/user", label: "Absen" }
          : undefined,
    });
  }

  return Array.from(eventsByDay.entries())
    .sort(([left], [right]) => left - right)
    .map(([date, events]) => {
      const statuses = events.map((event) => event.status);
      const status: CalendarEventStatus = statuses.includes("today")
        ? "today"
        : statuses.includes("upcoming")
          ? "upcoming"
          : statuses.includes("present")
            ? "present"
            : statuses.includes("absent")
              ? "absent"
              : "not-started";
      const weekLabels = uniqueStrings(
        events
          .map((event) => event.weekLabel ?? "")
          .filter((label) => label.length > 0),
      );
      const action = events.find((event) => event.action)?.action;

      return {
        date,
        title: uniqueStrings(events.map((event) => event.title)).join(" + "),
        description: uniqueStrings(
          events.map((event) => event.description),
        ).join(" · "),
        badge: uniqueStrings(events.map((event) => event.badge)).join(" · "),
        status,
        ...(weekLabels.length > 0 ? { weekLabel: weekLabels.join(" · ") } : {}),
        ...(action ? { action } : {}),
      };
    });
}

export default function UserSchedulePage() {
  const [data, setData] = useState<ScheduleData | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiGet<MemberProfile>("/api/member/me"),
      apiGet<MemberScheduleResponse>("/api/member/schedule"),
    ])
      .then(([profile, schedule]) => {
        if (cancelled) return;
        setData({ profile, schedule });
        setNow(new Date());
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Gagal memuat jadwal.",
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
        <UserScheduleSkeleton />
      </UserPageShell>
    );
  }

  if (error || !data || !now) {
    return (
      <UserPageShell>
        <UserPageError
          message={error ?? "Gagal memuat jadwal."}
          onRetry={retryLoad}
        />
      </UserPageShell>
    );
  }

  const { profile, schedule } = data;
  const className = profile.class.jenis;
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayIso = toIsoDate(now);
  const ownSessions = schedule.sessions.filter(
    (session) => session.classId === profile.classId,
  );
  const changeRows = getScheduleChangesForClass(schedule);
  const weekdayLabels = upcomingWeekdayLabels(ownSessions, now);
  const sessionTimes = uniqueSessionTimes(ownSessions, now);
  const monthEvents = buildScheduleEvents(
    schedule,
    profile.classId,
    className,
    year,
    month,
    todayIso,
  );
  const hasSchedule = ownSessions.length > 0 || changeRows.length > 0;

  return (
    <UserPageShell>
      <UserTopBar title="Jadwal" />

      <section className="px-4 pb-9 pt-1">
        <div className="rounded-[2rem] border border-white/20 bg-white/10 p-5 text-white shadow-[0_20px_45px_rgba(8,18,74,0.14)] backdrop-blur-sm">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/65">
            Kelas kamu
          </p>
          <div className="mt-1 flex items-end justify-between gap-3">
            <h2 className="text-2xl font-extrabold tracking-tight">
              {className}
            </h2>
            <p className="shrink-0 pb-0.5 text-right text-sm font-medium text-white/80">
              {weekdayLabels.length > 0
                ? weekdayLabels.join(" · ")
                : "Belum ada jadwal"}
            </p>
          </div>

          <div className="mt-4 border-t border-white/20" />

          {sessionTimes.length > 0 ? (
            <div className="mt-3 grid grid-cols-2 gap-4">
              {sessionTimes.map((slot, index) => (
                <div key={`${slot.startTime}-${slot.endTime}`}>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/65">
                    Sesi {index + 1}
                  </p>
                  <p className="mt-1 text-lg font-bold tracking-tight">
                    {formatTimeRange(slot.startTime, slot.endTime)}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-white/75">
              Belum ada sesi terjadwal untuk kelas ini.
            </p>
          )}
        </div>
      </section>

      <section className="relative z-10 flex-1 rounded-t-[2.75rem] bg-white px-5 pb-28 pt-6 text-[#101633]">
        {changeRows.length > 0 ? (
          <div className="mb-5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#7a642e]">
              Perubahan jadwal
            </p>
            {changeRows.map(({ change, originalSession }) => {
              const replacement = change.replacementSession;
              return (
                <div
                  key={change.id}
                  className="rounded-2xl border border-[#efd394] bg-[#fff5dc] p-3 text-[#6b4f12]"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-[#6b4f12] px-2.5 py-1 text-[10px] font-extrabold text-white">
                      {change.type === "LIBUR" ? "LIBUR" : "PINDAH JADWAL"}
                    </span>
                    <span className="text-[13px] font-extrabold">
                      {formatDateLongId(apiDateOnly(originalSession.date))} ·{" "}
                      {formatTimeRange(
                        originalSession.startTime,
                        originalSession.endTime,
                      )}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12px] font-medium leading-5">
                    {change.type === "PINDAH_JADWAL" && replacement
                      ? `Pindah ke ${formatDateLongId(apiDateOnly(replacement.date))} · ${formatTimeRange(replacement.startTime, replacement.endTime)} (${replacement.class.jenis}). `
                      : "Sesi libur. "}
                    Alasan: {change.reason}.
                  </p>
                </div>
              );
            })}
          </div>
        ) : null}

        {!hasSchedule ? (
          <UserEmptyState
            icon={<CalendarDays className="size-5" />}
            title="Belum ada jadwal untuk kelas ini"
            description="Sesi latihan yang dibuat admin akan tampil di sini."
          />
        ) : monthEvents.length > 0 ? (
          <CellToCardCalendarExpansion
            year={year}
            month={month}
            today={now.getDate()}
            events={monthEvents}
          />
        ) : (
          <UserEmptyState
            icon={<CalendarDays className="size-5" />}
            title="Tidak ada sesi di bulan ini"
            description="Belum ada sesi terjadwal untuk kelas ini pada bulan berjalan."
          />
        )}

        <Link
          href="/user/materi"
          className="mt-7 flex items-center justify-between gap-3 rounded-xl bg-[#f5f7ff] px-3 py-2.5 text-[13px] font-bold text-[#2046e9] transition-colors hover:bg-[#eef3ff]"
        >
          <span className="flex items-center gap-2">
            <BookOpen className="size-4" />
            Materi latihan
          </span>
          <ChevronRight className="size-4" />
        </Link>
      </section>
    </UserPageShell>
  );
}
