"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { BookOpen, CalendarDays, ChevronRight, X } from "lucide-react";
import { UserPageShell, UserToast, UserTopBar } from "@/components/fcc/user/user-shell";
import { UserScheduleSkeleton } from "@/components/fcc/user/user-page-skeletons";
import { UserEmptyState, UserPageError } from "@/components/fcc/user/user-states";
import {
  CellToCardCalendarExpansion,
  type CalendarEventAccent,
  type CellToCardCalendarAction,
  type CellToCardCalendarEvent,
  type CellToCardLegendItem,
} from "@/components/ui/cell-to-card-calendar-expansion";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { apiGet, apiPostJson } from "@/lib/dashboard-client";
import { formatDateLongId, parseIsoDate, toIsoDate } from "@/lib/date";
import {
  MONTHLY_LEAVE_REQUEST_LIMIT,
  apiDateOnly,
  countMonthlyLeaveRequests,
  formatTimeRange,
  getScheduleChangesForClass,
  isScheduleChangeActive,
  uniqueSessionTimes,
  upcomingWeekdayLabels,
  type CalendarEventStatus,
  type MemberAttendanceRecord,
  type MemberLeaveRequest,
  type MemberLeaveRequestMutation,
  type MemberProfile,
  type MemberScheduleResponse,
} from "@/lib/member";

type ScheduleData = {
  profile: MemberProfile;
  schedule: MemberScheduleResponse;
};

type LeaveTarget = {
  sessionId: string;
  date: string;
  startTime: string;
  endTime: string;
  className: string;
};

const CALENDAR_LEGEND: CellToCardLegendItem[] = [
  { label: "Boxing", accent: "boxing" },
  { label: "Muay Thai", accent: "muay-thai" },
  { label: "Sudah absen", accent: "attended" },
  { label: "Perubahan jadwal", accent: "mixed" },
  { label: "Libur (Minggu)", accent: "holiday" },
];

function uniqueStrings(values: string[]) {
  return Array.from(new Set(values.filter(Boolean)));
}

function classAccentKey(jenis: string): "boxing" | "muay-thai" | null {
  const value = jenis.toLowerCase();
  if (value.includes("boxing")) return "boxing";
  if (value.includes("muay") || value.includes("thai")) return "muay-thai";
  return null;
}

function defaultAccentForDate(date: Date): CalendarEventAccent {
  const weekday = date.getDay();
  if (weekday === 0) return "holiday";
  return weekday % 2 === 1 ? "muay-thai" : "boxing";
}

function buildMonthDayAccents(
  schedule: MemberScheduleResponse,
  className: string,
  year: number,
  month: number,
  todayIso: string,
  attendance: MemberAttendanceRecord[],
): Record<number, CalendarEventAccent> {
  const classAccent = classAccentKey(className);
  const changeDates = new Set<string>();
  for (const { change, originalSession } of getScheduleChangesForClass(
    schedule,
  )) {
    changeDates.add(apiDateOnly(originalSession.date));
    if (change.replacementSession) {
      changeDates.add(apiDateOnly(change.replacementSession.date));
    }
  }
  const attendedDates = new Set(
    attendance
      .filter((record) => record.status === "APPROVED")
      .map((record) => apiDateOnly(record.session.date))
      .filter((date) => date <= todayIso),
  );
  const sessionDates = new Set(
    schedule.sessions
      .filter(
        (session) =>
          session.classId === schedule.classId &&
          session.status !== "CANCELLED",
      )
      .map((session) => apiDateOnly(session.date)),
  );
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const accents: Record<number, CalendarEventAccent> = {};
  for (let day = 1; day <= daysInMonth; day += 1) {
    const date = new Date(year, month, day);
    const dateIso = toIsoDate(date);
    const weekdayAccent = defaultAccentForDate(date);
    if (weekdayAccent === "holiday") {
      accents[day] = "holiday";
    } else if (changeDates.has(dateIso)) {
      accents[day] = "mixed";
    } else if (attendedDates.has(dateIso)) {
      accents[day] = "attended";
    } else if (sessionDates.has(dateIso) && classAccent) {
      accents[day] = classAccent;
    } else {
      accents[day] = weekdayAccent;
    }
  }
  return accents;
}

function buildScheduleEvents(
  schedule: MemberScheduleResponse,
  classId: string,
  className: string,
  year: number,
  month: number,
  todayIso: string,
  leaves: MemberLeaveRequest[],
  canRequestLeave: boolean,
  onRequestLeave: (target: LeaveTarget) => void,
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
  const leaveBySessionId = new Map(
    leaves.map((leave) => [leave.sessionId, leave]),
  );
  const eventsByDay = new Map<number, CellToCardCalendarEvent[]>();

  function pushEvent(event: CellToCardCalendarEvent) {
    const current = eventsByDay.get(event.date) ?? [];
    current.push(event);
    eventsByDay.set(event.date, current);
  }

  function leaveActions(
    session: { id: string; startTime: string; endTime: string },
    dateOnly: string,
    status: CalendarEventStatus,
    leave: MemberLeaveRequest | undefined,
    ownClass: boolean,
  ): CellToCardCalendarAction[] {
    const actions: CellToCardCalendarAction[] = [];
    if (ownClass && status === "today") {
      actions.push({ href: "/user", label: "Absen" });
    }
    if (ownClass && canRequestLeave && !leave && dateOnly >= todayIso) {
      actions.push({
        label: `Ajukan izin (${formatTimeRange(session.startTime, session.endTime)})`,
        onClick: () =>
          onRequestLeave({
            sessionId: session.id,
            date: dateOnly,
            startTime: session.startTime,
            endTime: session.endTime,
            className,
          }),
      });
    }
    return actions;
  }

  function leaveNote(leave: MemberLeaveRequest | undefined) {
    if (leave?.status === "PENDING") {
      return " Izin diajukan, menunggu verifikasi admin.";
    }
    if (leave?.status === "REJECTED") {
      return ` Izin ditolak: ${leave.rejectionReason ?? "tanpa alasan"}.`;
    }
    return "";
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
    const leave = leaveBySessionId.get(session.id);

    if (leave?.status === "APPROVED") {
      pushEvent({
        date: day,
        title: `${className} · Izin`,
        description: `${timeRange} · Izin latihan disetujui. Alasan: ${leave.reason}.`,
        badge: "Izin",
        status: "absent",
        weekLabel: "Izin latihan",
      });
      continue;
    }

    const actions = leaveActions(session, dateOnly, status, leave, true);
    pushEvent({
      date: day,
      title: className,
      description: `${timeRange}${leaveNote(leave)}`,
      badge:
        leave?.status === "PENDING"
          ? "Menunggu izin"
          : status === "today"
            ? "Hari ini"
            : status === "upcoming"
              ? "Akan datang"
              : "Selesai",
      status,
      weekLabel:
        leave?.status === "PENDING" ? "Izin menunggu" : "Jadwal kelas",
      ...(actions.length > 0 ? { actions } : {}),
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
    const ownClass = replacement.classId === classId;
    const leave = ownClass ? leaveBySessionId.get(replacement.id) : undefined;

    if (leave?.status === "APPROVED") {
      pushEvent({
        date: replacementDate.getDate(),
        title: `${replacement.class.jenis} · Izin`,
        description: `${formatTimeRange(replacement.startTime, replacement.endTime)} · Izin latihan disetujui. Alasan: ${leave.reason}.`,
        badge: "Izin",
        status: "absent",
        weekLabel: "Izin latihan",
      });
      continue;
    }

    const actions = leaveActions(
      replacement,
      replacementDateOnly,
      status,
      leave,
      ownClass,
    );
    pushEvent({
      date: replacementDate.getDate(),
      title: `${replacement.class.jenis} · Sesi Pengganti`,
      description: `${formatTimeRange(replacement.startTime, replacement.endTime)} · Pengganti ${className} dari ${formatDateLongId(apiDateOnly(originalSession.date))}. Alasan: ${change.reason}.${leaveNote(leave)}`,
      badge: leave?.status === "PENDING" ? "Menunggu izin" : "Pengganti",
      status,
      weekLabel:
        leave?.status === "PENDING" ? "Izin menunggu" : "Jadwal pengganti",
      ...(actions.length > 0 ? { actions } : {}),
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
      const actions: CellToCardCalendarAction[] = [];
      const seenActionKeys = new Set<string>();
      for (const action of events.flatMap((event) => [
        ...(event.actions ?? []),
        ...(event.action ? [event.action] : []),
      ])) {
        const key = action.href
          ? `${action.label}|${action.href}`
          : action.label;
        if (seenActionKeys.has(key)) continue;
        seenActionKeys.add(key);
        actions.push(action);
      }

      return {
        date,
        title: uniqueStrings(events.map((event) => event.title)).join(" + "),
        description: uniqueStrings(
          events.map((event) => event.description),
        ).join(" · "),
        badge: uniqueStrings(events.map((event) => event.badge)).join(" · "),
        status,
        ...(weekLabels.length > 0 ? { weekLabel: weekLabels.join(" · ") } : {}),
        ...(actions.length > 0 ? { actions } : {}),
      };
    });
}

export default function UserSchedulePage() {
  const [data, setData] = useState<ScheduleData | null>(null);
  const [leaves, setLeaves] = useState<MemberLeaveRequest[]>([]);
  const [attendance, setAttendance] = useState<MemberAttendanceRecord[]>([]);
  const [now, setNow] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [leaveTarget, setLeaveTarget] = useState<LeaveTarget | null>(null);
  const [leaveReason, setLeaveReason] = useState("");
  const [leaveError, setLeaveError] = useState<string | null>(null);
  const [leaveSubmitting, setLeaveSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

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

  useEffect(() => {
    let cancelled = false;

    apiGet<MemberLeaveRequest[]>("/api/member/leave-requests")
      .then((leaveRows) => {
        if (!cancelled) setLeaves(leaveRows);
      })
      .catch(() => {
        if (!cancelled) setLeaves([]);
      });

    apiGet<MemberAttendanceRecord[]>("/api/member/attendance")
      .then((attendanceRows) => {
        if (!cancelled) setAttendance(attendanceRows);
      })
      .catch(() => {
        if (!cancelled) setAttendance([]);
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

  function openLeaveSheet(target: LeaveTarget) {
    setLeaveTarget(target);
    setLeaveReason("");
    setLeaveError(null);
  }

  async function submitLeave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!leaveTarget || leaveSubmitting) return;
    const reason = leaveReason.trim();
    if (reason.length < 3) {
      setLeaveError("Isi alasan izin minimal 3 karakter.");
      return;
    }
    setLeaveSubmitting(true);
    setLeaveError(null);
    try {
      const result = await apiPostJson<MemberLeaveRequestMutation>(
        "/api/member/leave-requests",
        { sessionId: leaveTarget.sessionId, reason },
      );
      setLeaves((current) => [
        result.leaveRequest,
        ...current.filter((item) => item.id !== result.leaveRequest.id),
      ]);
      setLeaveTarget(null);
      setNotice(
        result.idempotent
          ? "Pengajuan izin yang sama masih menunggu verifikasi admin."
          : "Pengajuan izin latihan dikirim. Tunggu verifikasi admin.",
      );
    } catch (submitError) {
      setLeaveError(
        submitError instanceof Error
          ? submitError.message
          : "Gagal mengirim pengajuan izin.",
      );
    } finally {
      setLeaveSubmitting(false);
    }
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
  const activeChangeRows = changeRows.filter(({ change, originalSession }) =>
    isScheduleChangeActive(change, originalSession, todayIso),
  );
  const weekdayLabels = upcomingWeekdayLabels(ownSessions, now);
  const sessionTimes = uniqueSessionTimes(ownSessions, now);
  const leaveQuotaUsed = countMonthlyLeaveRequests(leaves, now);
  const leaveQuotaLeft = Math.max(
    0,
    MONTHLY_LEAVE_REQUEST_LIMIT - leaveQuotaUsed,
  );
  const monthEvents = buildScheduleEvents(
    schedule,
    profile.classId,
    className,
    year,
    month,
    todayIso,
    leaves,
    leaveQuotaLeft > 0,
    openLeaveSheet,
  );
  const monthDayAccents = buildMonthDayAccents(
    schedule,
    className,
    year,
    month,
    todayIso,
    attendance,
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
        {activeChangeRows.length > 0 ? (
          <div className="mb-5 space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#7a642e]">
              Perubahan jadwal
            </p>
            {activeChangeRows.map(({ change, originalSession }) => {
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

        <div className="mb-5 flex items-start justify-between gap-3 rounded-2xl border border-[#dfe7f5] bg-[#f8faff] p-3.5">
          <div className="min-w-0">
            <p className="text-sm font-bold">Izin latihan</p>
            <p className="mt-0.5 text-xs leading-5 text-[#6f7c95]">
              Pilih sesi di kalender lalu tekan &quot;Ajukan izin&quot;.
              Maksimal {MONTHLY_LEAVE_REQUEST_LIMIT} pengajuan per bulan
              kalender.
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-white px-3 py-1 text-xs font-bold text-[#2046e9]">
            {leaveQuotaUsed}/{MONTHLY_LEAVE_REQUEST_LIMIT} bulan ini
          </span>
        </div>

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
            dayAccents={monthDayAccents}
            events={monthEvents}
            emptyDayDetail={{
              title: "Tidak ada sesi",
              description: "Tidak ada jadwal latihan pada tanggal ini.",
              badge: "Kosong",
            }}
            legend={CALENDAR_LEGEND}
            legendPosition="bottom"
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

      <Sheet
        open={leaveTarget !== null}
        onOpenChange={(open) => {
          if (!open && !leaveSubmitting) setLeaveTarget(null);
        }}
      >
        <SheetContent
          side="center"
          showCloseButton={false}
          className="max-h-[calc(100svh-2rem)] w-[calc(100%-2rem)] max-w-[480px] overflow-y-auto overscroll-contain rounded-[2rem] border-0 bg-white px-5 pb-6 pt-5 text-foreground shadow-[0_24px_70px_rgba(8,18,74,0.28)]"
        >
          {leaveTarget ? (
            <>
              <SheetHeader className="gap-0 p-0">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <SheetTitle className="text-xl font-semibold tracking-tight">
                      Ajukan izin latihan
                    </SheetTitle>
                    <SheetDescription className="mt-1 text-sm text-muted-foreground">
                      {leaveTarget.className} ·{" "}
                      {formatDateLongId(leaveTarget.date)} ·{" "}
                      {formatTimeRange(
                        leaveTarget.startTime,
                        leaveTarget.endTime,
                      )}
                    </SheetDescription>
                  </div>
                  <SheetClose
                    render={
                      <button
                        type="button"
                        aria-label="Tutup form izin latihan"
                        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-foreground/[0.05] text-foreground transition-colors hover:bg-foreground/[0.09]"
                      >
                        <X className="size-5" />
                      </button>
                    }
                  />
                </div>
              </SheetHeader>

              <form
                onSubmit={(event) => void submitLeave(event)}
                noValidate
                className="mt-5 space-y-3"
              >
                <label className="block space-y-2">
                  <span className="text-sm font-medium">Alasan izin</span>
                  <textarea
                    value={leaveReason}
                    onChange={(event) => setLeaveReason(event.target.value)}
                    rows={3}
                    maxLength={500}
                    placeholder="Contoh: sakit, urusan keluarga"
                    className="min-h-[88px] w-full rounded-2xl border border-border bg-white px-4 py-3 text-sm outline-none focus:border-[#2046e9]"
                  />
                </label>
                <p className="text-xs leading-5 text-muted-foreground">
                  Izin baru ditandai di kalender setelah disetujui admin. Sisa
                  kuota bulan ini: {leaveQuotaLeft}/
                  {MONTHLY_LEAVE_REQUEST_LIMIT}.
                </p>
                {leaveError ? (
                  <p
                    role="alert"
                    className="rounded-2xl bg-[#fff1f2] px-4 py-3 text-sm font-medium text-[#b52835]"
                  >
                    {leaveError}
                  </p>
                ) : null}
                <div className="flex flex-col gap-2 sm:flex-row">
                  <button
                    type="submit"
                    disabled={leaveSubmitting || leaveQuotaLeft <= 0}
                    className="flex h-12 flex-1 items-center justify-center rounded-full bg-[#2046e9] text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {leaveSubmitting
                      ? "Mengirim..."
                      : "Kirim pengajuan izin"}
                  </button>
                  <button
                    type="button"
                    disabled={leaveSubmitting}
                    onClick={() => setLeaveTarget(null)}
                    className="h-12 flex-1 rounded-full border border-border bg-white text-sm font-medium"
                  >
                    Batal
                  </button>
                </div>
              </form>
            </>
          ) : null}
        </SheetContent>
      </Sheet>

      <UserToast message={notice} onClose={() => setNotice(null)} />
    </UserPageShell>
  );
}
