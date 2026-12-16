"use client";

import Link from "next/link";
import { BookOpen, ChevronRight } from "lucide-react";
import { UserPageShell, UserTopBar } from "@/components/fcc/user/user-shell";
import { UserScheduleSkeleton } from "@/components/fcc/user/user-page-skeletons";
import {
  CellToCardCalendarExpansion,
  type CellToCardCalendarEvent,
} from "@/components/ui/cell-to-card-calendar-expansion";
import { useUserPageLoading } from "@/hooks/use-user-page-loading";
import {
  userClassChanges,
  userClassInfo,
  userMember,
  userScheduleCalendar,
  userScheduleWeeks,
} from "@/lib/data/user";
import { formatDateLongId, parseIsoDate, toIsoDate } from "@/lib/date";

function buildScheduleEvents(): CellToCardCalendarEvent[] {
  const { year, month } = userScheduleCalendar;
  const eventsByDate = new Map<number, CellToCardCalendarEvent>();

  userScheduleWeeks.forEach((week) => {
    week.days.forEach((day) => {
      const dateNumber = Number(day.date);
      const iso = toIsoDate(new Date(year, month, dateNumber));
      const change = userClassChanges.find(
        (item) =>
          item.date === iso && item.classKey === userMember.classKey,
      );

      if (!change) {
        eventsByDate.set(dateNumber, {
          date: dateNumber,
          title: day.className,
          description: day.detail,
          badge: day.badge ?? "Akan datang",
          status: day.status,
          weekLabel: week.label,
          action:
            day.status === "today"
              ? { href: "/user", label: "Absen" }
              : undefined,
        });
        return;
      }

      eventsByDate.set(dateNumber, {
        date: dateNumber,
        title: `${day.className} · ${change.type}`,
        description:
          change.type === "PINDAH JADWAL" && change.replacementDate
            ? `Sesi ${change.sessionLabel} dipindah ke ${formatDateLongId(change.replacementDate)} · ${change.replacementSessionLabel ?? "—"}. Sesi lain tetap sesuai jadwal. Alasan: ${change.reason}.`
            : `Sesi ${change.sessionLabel} LIBUR. Alasan: ${change.reason}.`,
        badge: change.type,
        status: change.type === "LIBUR" ? "absent" : "upcoming",
        weekLabel: week.label,
      });
    });
  });

  userClassChanges.forEach((change) => {
    if (change.type !== "PINDAH JADWAL" || !change.replacementDate) return;
    const replacement = parseIsoDate(change.replacementDate);
    if (
      !replacement ||
      replacement.getMonth() !== month ||
      replacement.getFullYear() !== year
    ) {
      return;
    }

    const dayNumber = replacement.getDate();
    const replacementClass =
      change.replacementClassKey === "boxing" ? "Boxing" : "Muay Thai";
    const note = `Pengganti ${change.sessionLabel} dari ${formatDateLongId(change.date)} · ${replacementClass} ${change.replacementSessionLabel ?? ""}. Alasan: ${change.reason}.`;
    const existing = eventsByDate.get(dayNumber);

    if (existing) {
      eventsByDate.set(dayNumber, {
        ...existing,
        title: `${existing.title} + Pengganti`,
        description: `${existing.description} ${note}`,
        badge: "Ada pengganti",
      });
      return;
    }

    eventsByDate.set(dayNumber, {
      date: dayNumber,
      title: `${replacementClass} · Sesi Pengganti`,
      description: note,
      badge: "Pengganti",
      status: "upcoming",
      weekLabel: "Jadwal pengganti",
    });
  });

  return Array.from(eventsByDate.values());
}

const scheduleEvents = buildScheduleEvents();

export default function UserSchedulePage() {
  const isLoading = useUserPageLoading();

  if (isLoading) {
    return (
      <UserPageShell>
        <UserScheduleSkeleton />
      </UserPageShell>
    );
  }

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
              {userClassInfo.name}
            </h2>
            <p className="shrink-0 pb-0.5 text-sm font-medium text-white/80">
              {userClassInfo.days}
            </p>
          </div>

          <div className="mt-4 border-t border-white/20" />

          <div className="mt-3 grid grid-cols-2 gap-4">
            {userClassInfo.sessions.map((session) => (
              <div key={session.label}>
                <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-white/65">
                  {session.label}
                </p>
                <p className="mt-1 text-lg font-bold tracking-tight">
                  {session.time}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="relative z-10 flex-1 rounded-t-[2.75rem] bg-white px-5 pb-28 pt-6 text-[#101633]">
        {userClassChanges.length > 0 ? (
          <div className="mb-5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#7a642e]">
              Perubahan jadwal
            </p>
            {userClassChanges.map((change) => (
              <div
                key={change.id}
                className="rounded-2xl border border-[#efd394] bg-[#fff5dc] p-3 text-[#6b4f12]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[#6b4f12] px-2.5 py-1 text-[10px] font-extrabold text-white">
                    {change.type}
                  </span>
                  <span className="text-[13px] font-extrabold">
                    {formatDateLongId(change.date)} · {change.sessionLabel}
                  </span>
                </div>
                <p className="mt-1.5 text-[12px] font-medium leading-5">
                  {change.type === "PINDAH JADWAL" && change.replacementDate
                    ? `Pindah ke ${formatDateLongId(change.replacementDate)} · ${change.replacementSessionLabel ?? "—"}. `
                    : "Sesi libur. "}
                  Alasan: {change.reason}.
                </p>
              </div>
            ))}
          </div>
        ) : null}

        <CellToCardCalendarExpansion
          year={userScheduleCalendar.year}
          month={userScheduleCalendar.month}
          today={userScheduleCalendar.today}
          events={scheduleEvents}
        />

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
