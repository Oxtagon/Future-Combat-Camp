"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Bell,
  CalendarClock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  QrCode,
  ShieldCheck,
  Swords,
  Users,
  X,
} from "lucide-react";
import { CalloutSheet } from "@/components/fcc/user/callout-sheet";
import { QrSheet } from "@/components/fcc/user/qr-sheet";
import { UserHomeSkeleton } from "@/components/fcc/user/user-home-skeleton";
import { UserPageShell, UserToast } from "@/components/fcc/user/user-shell";
import { UserEmptyState, UserPageError } from "@/components/fcc/user/user-states";
import {
  MiniCalendar,
  MiniCalendarDay,
  MiniCalendarDays,
} from "@/components/kibo-ui/mini-calendar";
import { PaymentMethods, type PaymentMethod } from "@/components/ui/payment-methods";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { apiGet, apiPatchJson, apiPostJson } from "@/lib/dashboard-client";
import { formatDateId, parseIsoDate, toIsoDate } from "@/lib/date";
import {
  apiDateOnly,
  daysUntil,
  formatDateTimeId,
  formatTimeRange,
  getActiveMembership,
  getScheduleChangesForClass,
  memberStatusView,
  membershipProgress,
  type AttendanceQrResponse,
  type AttendanceQrView,
  type MemberAttendanceRecord,
  type MemberCallout,
  type MemberCalloutsResponse,
  type MemberNotification,
  type MemberProfile,
  type MemberScheduleResponse,
  type MemberSessionOption,
} from "@/lib/member";

type HomeData = {
  profile: MemberProfile;
  schedule: MemberScheduleResponse;
  sessions: MemberSessionOption[];
  notifications: MemberNotification[];
  callouts: MemberCalloutsResponse;
};

function startOfLocalWeek(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = start.getDay();
  start.setDate(start.getDate() + (day === 0 ? -6 : 1 - day));
  return start;
}

function classScheduleColor(jenis: string) {
  const value = jenis.toLowerCase();
  if (value.includes("boxing")) return "#dc2626";
  if (value.includes("muay") || value.includes("thai")) return "#2563eb";
  return "#ffffff";
}

export default function UserHomePage() {
  const [data, setData] = useState<HomeData | null>(null);
  const [now, setNow] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(undefined);
  const [calendarMonthOffset, setCalendarMonthOffset] = useState(0);
  const [qrBySession, setQrBySession] = useState<Record<string, AttendanceQrView>>({});
  const [qrSessionId, setQrSessionId] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [qrShown, setQrShown] = useState(false);
  const [qrLoading, setQrLoading] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [calloutOpen, setCalloutOpen] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const calendarScrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.all([
      apiGet<MemberProfile>("/api/member/me"),
      apiGet<MemberScheduleResponse>("/api/member/schedule"),
      apiGet<MemberSessionOption[]>("/api/member/sessions"),
      apiGet<MemberNotification[]>("/api/member/notifications"),
      apiGet<MemberAttendanceRecord[]>("/api/member/attendance"),
      apiGet<MemberCalloutsResponse>("/api/member/callouts").catch(
        (): MemberCalloutsResponse => ({
          callouts: [],
          opponents: [],
          coaches: [],
        }),
      ),
    ])
      .then(([profile, schedule, sessions, notifications, attendance, callouts]) => {
        if (cancelled) return;
        const loadedAt = new Date();
        const activeQrBySession: Record<string, AttendanceQrView> = {};
        for (const record of attendance) {
          if (
            record.status === "PENDING" &&
            record.qrToken?.status === "PENDING" &&
            new Date(record.qrToken.expiresAt).getTime() > loadedAt.getTime()
          ) {
            activeQrBySession[record.session.id] = {
              qr: {
                token: record.qrToken.token,
                createdAt: record.qrToken.createdAt,
                expiresAt: record.qrToken.expiresAt,
              },
              session: record.session,
            };
          }
        }
        setData({ profile, schedule, sessions, notifications, callouts });
        setNow(loadedAt);
        setSelectedDate(loadedAt);
        setSelectedSessionId(null);
        setQrBySession(activeQrBySession);
        setQrSessionId(null);
        setQrOpen(false);
        setQrShown(false);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Gagal memuat beranda.",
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
    if (calendarScrollRef.current) calendarScrollRef.current.scrollLeft = 0;
  }, [calendarMonthOffset]);

  useEffect(() => {
    let cancelled = false;
    async function refreshProfile() {
      try {
        const profile = await apiGet<MemberProfile>("/api/member/me");
        if (!cancelled) {
          setData((current) => (current ? { ...current, profile } : current));
        }
      } catch {
        // Biarkan data terakhir tetap tampil jika penyegaran gagal.
      }
    }
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void refreshProfile();
    };
    const interval = window.setInterval(refreshWhenVisible, 15_000);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    window.addEventListener("focus", refreshWhenVisible);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      window.removeEventListener("focus", refreshWhenVisible);
    };
  }, []);

  useEffect(() => {
    if (loading || !now) return;
    const container = calendarScrollRef.current;
    if (!container) return;
    const selected = container.querySelector<HTMLElement>(
      '[aria-pressed="true"]',
    );
    if (!selected) return;

    const containerRect = container.getBoundingClientRect();
    const selectedRect = selected.getBoundingClientRect();
    const target =
      container.scrollLeft +
      selectedRect.left -
      containerRect.left -
      (containerRect.width - selectedRect.width) / 2;
    container.scrollLeft = Math.max(0, target);
  }, [loading, now]);

  function retryLoad() {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }

  async function showAttendanceQr(session: MemberSessionOption) {
    if (qrLoading) return;
    const existingQr = qrBySession[session.id] ?? null;
    if (
      existingQr &&
      new Date(existingQr.qr.expiresAt).getTime() > Date.now()
    ) {
      setQrSessionId(session.id);
      setQrShown(true);
      setQrOpen(true);
      return;
    }

    setQrLoading(true);
    try {
      const created = await apiPostJson<AttendanceQrResponse>(
        "/api/member/attendance",
        { sessionId: session.id },
      );
      setQrBySession((current) => ({
        ...current,
        [session.id]: {
          qr: {
            token: created.qr.token,
            createdAt: created.qr.createdAt,
            expiresAt: created.qr.expiresAt,
          },
          session: created.session,
        },
      }));
      setQrSessionId(session.id);
      setQrShown(true);
      setQrOpen(true);
      setData((current) =>
        current
          ? {
              ...current,
              sessions: current.sessions.map((item) =>
                item.id === session.id
                  ? {
                      ...item,
                      quotaUsed: created.quotaUsed,
                      quotaLeft: created.quotaLeft,
                      ownAttendance: {
                        status: "PENDING",
                        waktu: created.qr.createdAt,
                        qrExpiresAt: created.qr.expiresAt,
                      },
                    }
                  : item,
              ),
            }
          : current,
      );
    } catch (qrError) {
      setNotice(
        qrError instanceof Error
          ? qrError.message
          : "Gagal membuat QR absensi.",
      );
    } finally {
      setQrLoading(false);
    }
  }

  async function markNotificationRead(id: string) {
    if (markingId) return;
    setMarkingId(id);
    try {
      const updated = await apiPatchJson<MemberNotification>(
        `/api/member/notifications/${encodeURIComponent(id)}`,
        {},
      );
      setData((current) =>
        current
          ? {
              ...current,
              notifications: current.notifications.map((item) =>
                item.id === updated.id ? updated : item,
              ),
            }
          : current,
      );
    } catch (markError) {
      setNotice(
        markError instanceof Error
          ? markError.message
          : "Gagal menandai notifikasi.",
      );
    } finally {
      setMarkingId(null);
    }
  }

  if (loading) {
    return (
      <UserPageShell>
        <UserHomeSkeleton />
      </UserPageShell>
    );
  }

  if (error || !data || !now) {
    return (
      <UserPageShell>
        <UserPageError
          message={error ?? "Gagal memuat beranda."}
          onRetry={retryLoad}
        />
      </UserPageShell>
    );
  }

  const { profile, schedule, sessions, notifications, callouts } = data;
  const incomingCalloutCount = callouts.callouts.filter(
    (callout) =>
      callout.opponent?.id === profile.id &&
      callout.status === "PENDING_CONFIRMATION",
  ).length;
  const activeMembership = getActiveMembership(profile, now);
  const statusView = memberStatusView(profile, activeMembership);
  const remainingDays = activeMembership
    ? daysUntil(activeMembership.endDate, now)
    : null;
  const remainingSessions = activeMembership
    ? profile.trainingSessions
    : null;
  const todayIso = toIsoDate(now);
  const calendarToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const calendarMonthStart = new Date(
    now.getFullYear(),
    now.getMonth() + calendarMonthOffset,
    1,
  );
  const calendarDaysInMonth = new Date(
    calendarMonthStart.getFullYear(),
    calendarMonthStart.getMonth() + 1,
    0,
  ).getDate();
  const calendarMonthLabel = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  }).format(calendarMonthStart);
  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
  }).format(now);

  const scheduleById = new Map(
    schedule.sessions.map((session) => [session.id, session]),
  );
  const ownScheduledSessions = schedule.sessions.filter(
    (session) =>
      session.classId === profile.classId &&
      session.status === "SCHEDULED" &&
      session.scheduleChange?.type !== "LIBUR" &&
      session.scheduleChange?.type !== "PINDAH_JADWAL",
  );
  const calendarSessionDates = new Set<string>();
  for (const session of ownScheduledSessions) {
    calendarSessionDates.add(apiDateOnly(session.date));
  }
  for (const { change } of getScheduleChangesForClass(schedule)) {
    if (change.type === "PINDAH_JADWAL" && change.replacementSession) {
      calendarSessionDates.add(apiDateOnly(change.replacementSession.date));
    }
  }
  const calendarSessionColor = classScheduleColor(profile.class.jenis);
  const hasCalendarSession = (date: Date) => {
    const dateIso = toIsoDate(date);
    return dateIso >= todayIso && calendarSessionDates.has(dateIso);
  };

  const weekStart = startOfLocalWeek(now);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);
  const weekSessions = ownScheduledSessions.filter((session) => {
    const date = parseIsoDate(apiDateOnly(session.date));
    return date && date >= weekStart && date < weekEnd;
  });
  const todaySessionCount = ownScheduledSessions.filter(
    (session) => apiDateOnly(session.date) === todayIso,
  ).length;
  const upcomingWeekCount = weekSessions.filter(
    (session) => apiDateOnly(session.date) > todayIso,
  ).length;

  const todaySessions = sessions
    .filter(
      (session) =>
        session.classId === profile.classId &&
        apiDateOnly(session.date) === todayIso &&
        !scheduleById.get(session.id)?.scheduleChange,
    )
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const selectedSession =
    todaySessions.find((session) => session.id === selectedSessionId) ??
    todaySessions[0] ??
    null;
  const selectedSessionIndex = selectedSession
    ? todaySessions.findIndex((session) => session.id === selectedSession.id)
    : -1;
  const sessionOptions: PaymentMethod[] = todaySessions.map(
    (session, index) => ({
      id: session.id,
      label: `Sesi ${index + 1}`,
      description: formatTimeRange(session.startTime, session.endTime),
      icon: <Flame className="size-[18px]" strokeWidth={1.8} />,
    }),
  );
  const unreadCount = notifications.filter(
    (notification) => !notification.isRead,
  ).length;
  const selectedAttendance = selectedSession?.ownAttendance ?? null;
  const qrResult = qrSessionId ? qrBySession[qrSessionId] ?? null : null;
  const hasLocalQrForSelected = Boolean(
    selectedSession && qrBySession[selectedSession.id],
  );

  return (
    <UserPageShell className="">
      <section className="px-6 pb-3 pt-4 text-white">
        <div className="sticky top-0 z-50 relative flex items-center justify-between gap-3 rounded-[1.75rem] border border-white/25 bg-white/10 px-3.5 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_18px_40px_rgba(8,18,74,0.16)] backdrop-blur-sm backdrop-saturate-150">
          <div className="min-w-0">
            <p className="font-mono text-[8px] font-light uppercase leading-none tracking-[0.1em] text-white">Selamat sore</p>
            <h1 className="mt-0 truncate text-lg font-semibold leading-none tracking-tight">{profile.name}</h1>
          </div>

          <Image
            src="/brand/future-combat-camp-logo.webp"
            alt="Future Combat Camp"
            width={480}
            height={335}
            priority
            className="pointer-events-none absolute left-1/2 top-1/2 h-7 w-auto -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-[0_0_3px_rgba(255,255,255,0.35)]"
          />

          <button type="button" onClick={() => setNotifOpen(true)} aria-label="Notifikasi" className="relative ml-auto flex size-8 shrink-0 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20">
            <Bell className="size-3.5" />
            {unreadCount > 0 ? (
              <span className="absolute right-1 top-1 size-2.5 rounded-full border-2 border-[#415ae8] bg-[#ff4d5f]" />
            ) : null}
          </button>
        </div>

        <MiniCalendar
          value={selectedDate}
          onValueChange={(date) => {
            if (date) setSelectedDate(date);
          }}
          startDate={calendarMonthStart}
          days={calendarDaysInMonth}
          aria-label="Kalender bulan ini"
          className="mt-4 w-full min-w-0 flex-col items-stretch gap-1 rounded-[1.5rem] border border-white/20 bg-white/[0.08] px-1.5 py-1.5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_24px_50px_rgba(8,18,74,0.18)] backdrop-blur-sm backdrop-saturate-150"
        >
          <div className="flex items-center justify-center gap-1.5 px-2 pt-0.5">
            <button
              type="button"
              aria-label="Bulan sebelumnya"
              onClick={() => setCalendarMonthOffset((offset) => offset - 1)}
              className="flex size-5 shrink-0 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/15 hover:text-white"
            >
              <ChevronLeft className="size-3.5" />
            </button>
            <p className="min-w-[7.5rem] text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70">
              {calendarMonthLabel}
            </p>
            <button
              type="button"
              aria-label="Bulan berikutnya"
              onClick={() => setCalendarMonthOffset((offset) => offset + 1)}
              className="flex size-5 shrink-0 items-center justify-center rounded-full text-white/70 transition-colors hover:bg-white/15 hover:text-white"
            >
              <ChevronRight className="size-3.5" />
            </button>
          </div>
          <div
            ref={calendarScrollRef}
            data-mini-calendar-scroll
            className="min-w-0 w-full overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <MiniCalendarDays className="w-max min-w-full gap-0.5">
              {(date) => (
                <MiniCalendarDay
                  key={`${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`}
                  date={date}
                  today={calendarToday}
                  hasSession={hasCalendarSession(date)}
                  sessionColor={calendarSessionColor}
                />
              )}
            </MiniCalendarDays>
          </div>
        </MiniCalendar>

        <div className="mt-3 rounded-[1.75rem] border border-white/25 bg-white/10 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_24px_50px_rgba(8,18,74,0.18)] backdrop-blur-sm backdrop-saturate-150">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[13px] font-semibold">Minggu Ini</p>
            <span
              className={
                statusView.active
                  ? "flex items-center gap-1.5 rounded-full bg-[#c8f5d9] px-2.5 py-0.5 text-[10px] font-bold text-[#187544]"
                  : "flex items-center gap-1.5 rounded-full bg-[#fff0c2] px-2.5 py-0.5 text-[10px] font-bold text-[#7a5b00]"
              }
            >
              <span
                className={
                  statusView.active
                    ? "size-1.5 rounded-full bg-[#20a35b]"
                    : "size-1.5 rounded-full bg-[#b8860b]"
                }
              />
              {statusView.label}
            </span>
          </div>

          <div className="mt-2.5 flex items-end gap-2.5">
            <span className="text-[2.75rem] font-extrabold leading-[0.8] tracking-tight">{weekSessions.length}</span>
            <span className="pb-0.5 text-base font-medium text-white/85">sesi latihan</span>
          </div>

          <div className="mt-4 border-t border-white/25" />

          <div className="mt-3 grid grid-cols-3 divide-x divide-white/20 text-center">
            <div>
              <p className="text-xl font-bold">{todaySessionCount}</p>
              <p className="mt-1 text-[11px] text-white/80">Hari ini</p>
            </div>
            <div>
              <p className="text-xl font-bold">{upcomingWeekCount}</p>
              <p className="mt-1 text-[11px] text-white/80">Mendatang</p>
            </div>
            <div>
              <p className="text-xl font-bold">{remainingSessions ?? "—"}</p>
              <p className="mt-1 text-[11px] text-white/80">Sisa sesi</p>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 flex flex-1 flex-col rounded-t-[2.75rem] bg-white px-8 pb-28 pt-4 text-[#101633]">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-extrabold tracking-tight">Pilih sesi hari ini</h2>
          <p className="shrink-0 pt-1 text-right text-[12px] leading-4 text-[#73809c]">{todayLabel}</p>
        </div>

        {todaySessions.length > 0 && selectedSession ? (
          <>
            <PaymentMethods
              methods={sessionOptions}
              value={selectedSession.id}
              onValueChange={(id) => setSelectedSessionId(id)}
              aria-label="Pilih sesi hari ini"
              className="mt-3"
            />

            <div className="mt-3 rounded-[1.5rem] bg-[#f5f7ff] p-2.5">
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-extrabold tracking-tight">
                  {selectedSession.class.jenis} · Sesi {selectedSessionIndex + 1}
                </p>
                <p className="shrink-0 pt-1 text-[10px] text-[#687591]">
                  {formatTimeRange(selectedSession.startTime, selectedSession.endTime)} · sisa {selectedSession.quotaLeft} kuota
                </p>
              </div>

              <button
                type="button"
                disabled={
                  qrLoading || selectedAttendance?.status === "APPROVED"
                }
                onClick={() => void showAttendanceQr(selectedSession)}
                className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-800 text-sm font-bold text-white shadow-[0_12px_26px_rgba(32,70,233,0.32)] transition-transform active:translate-y-px disabled:cursor-not-allowed disabled:opacity-65"
              >
                <QrCode className="size-4" />
                {qrLoading
                  ? "Menyiapkan QR..."
                  : selectedAttendance?.status === "APPROVED"
                    ? "Absensi sudah disetujui"
                    : hasLocalQrForSelected
                      ? "Lihat QR absen"
                      : "Tampilkan QR absen"}
              </button>

              {selectedAttendance?.status === "APPROVED" ? (
                <p className="mt-2 text-center text-[10px] font-semibold text-[#187544]">
                  Kehadiran sesi ini sudah diverifikasi admin.
                </p>
              ) : selectedAttendance?.status === "PENDING" ? (
                <p className="mt-2 text-center text-[10px] font-semibold text-[#6b4f12]">
                  Absensi sesi ini menunggu verifikasi admin.
                </p>
              ) : selectedAttendance?.status === "REJECTED" ? (
                <p className="mt-2 text-center text-[10px] font-semibold text-[#b52835]">
                  Absensi sebelumnya ditolak. Kamu bisa membuat QR baru.
                </p>
              ) : selectedAttendance?.status === "EXPIRED" ? (
                <p className="mt-2 text-center text-[10px] font-semibold text-[#6b4f12]">
                  QR sebelumnya kedaluwarsa. Buat QR baru untuk sesi ini.
                </p>
              ) : null}

              <p className="mt-2 flex items-center gap-2 text-[10px] text-[#687591]">
                <ShieldCheck className="size-3.5 shrink-0" />
                Admin akan scan QR kamu saat tiba
              </p>
            </div>
          </>
        ) : (
          <UserEmptyState
            className="mt-3"
            icon={<CalendarDays className="size-5" />}
            title="Belum ada sesi terjadwal hari ini"
            description={`Tidak ada sesi ${profile.class.jenis} yang dapat diabsen hari ini.`}
          />
        )}

        <div className="mt-4 rounded-[1.5rem] border border-[#efd394] bg-[#fff5dc] p-3.5 shadow-[0_10px_24px_rgba(167,122,0,0.08)]">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-2.5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[#ffe8b0] text-[#7a5b00]">
                <CalendarClock className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#8a6a1a]">
                  Membership
                </p>
                <p className="mt-0.5 text-[13px] font-extrabold leading-5 text-[#3d2e06]">
                  {activeMembership
                    ? `Aktif sampai ${formatDateId(apiDateOnly(activeMembership.endDate))}`
                    : "Membership tidak aktif"}
                </p>
                <p className="mt-0.5 text-[10px] leading-4 text-[#7a642e]">
                  {activeMembership
                    ? `Sisa ${remainingDays ?? 0} hari. Perpanjang sebelum masa aktif berakhir.`
                    : "Perpanjang untuk mengaktifkan kembali membership."}
                </p>
              </div>
            </div>
            <Link
              href="/user/perpanjang"
              className="shrink-0 rounded-full bg-blue-800 px-3.5 py-2 text-[10px] font-bold text-white shadow-[0_8px_18px_rgba(32,70,233,0.22)] transition-transform active:translate-y-px"
            >
              Perpanjang
            </Link>
          </div>

          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#ead8a3]">
            <div
              className="h-full rounded-full bg-[#a77a00] transition-[width] duration-500 ease-out"
              style={{
                width: `${activeMembership ? membershipProgress(activeMembership.startDate, activeMembership.endDate, now) : 0}%`,
              }}
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setCalloutOpen(true)}
            className="group flex h-full min-w-0 flex-col justify-between gap-2 rounded-[1.25rem] border border-[#c9d7fb] bg-[#eef3ff] p-3 text-left transition-colors hover:border-[#a9c0f7] hover:bg-[#e4ecff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2046e9]/40 active:translate-y-px"
          >
            <span className="flex items-start justify-between gap-1">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-[0.65rem] bg-blue-800 text-white shadow-[0_6px_14px_rgba(32,70,233,0.24)]">
                <Swords className="size-4" />
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-[#2046e9]/55 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
            <span className="block min-w-0">
              <span className="block text-[11px] font-extrabold leading-[1.2]">
                Callout &amp; Sparing
              </span>
              <span className="mt-0.5 block truncate text-[9px] font-medium leading-3 text-[#687591]">
                {incomingCalloutCount > 0
                  ? `${incomingCalloutCount} menunggu`
                  : "Tantang sparing"}
              </span>
            </span>
          </button>

          <Link
            href="/user/private-training"
            className="group flex h-full min-w-0 flex-col justify-between gap-2 rounded-[1.25rem] border border-[#c9d7fb] bg-[#eef3ff] p-3 text-left transition-colors hover:border-[#a9c0f7] hover:bg-[#e4ecff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2046e9]/40 active:translate-y-px"
          >
            <span className="flex items-start justify-between gap-1">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-[0.65rem] bg-blue-800 text-white shadow-[0_6px_14px_rgba(32,70,233,0.24)]">
                <Dumbbell className="size-4" />
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-[#2046e9]/55 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
            <span className="block min-w-0">
              <span className="block text-[11px] font-extrabold leading-[1.2]">
                Private Training
              </span>
              <span className="mt-0.5 block truncate text-[9px] font-medium leading-3 text-[#687591]">
                Pilih jadwal
              </span>
            </span>
          </Link>

          <a
            href="https://chat.whatsapp.com/FV19ASpCJUzKXXFUwM5RrA"
            target="_blank"
            rel="noopener noreferrer"
            className="group flex h-full min-w-0 flex-col justify-between gap-2 rounded-[1.25rem] border border-[#c9d7fb] bg-[#eef3ff] p-3 text-left transition-colors hover:border-[#a9c0f7] hover:bg-[#e4ecff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2046e9]/40 active:translate-y-px"
          >
            <span className="flex items-start justify-between gap-1">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-[0.65rem] bg-blue-800 text-white shadow-[0_6px_14px_rgba(32,70,233,0.24)]">
                <Users className="size-4" />
              </span>
              <ArrowUpRight className="size-3.5 shrink-0 text-[#2046e9]/55 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
            <span className="block min-w-0">
              <span className="block text-[11px] font-extrabold leading-[1.2]">
                Join komunitas
              </span>
              <span className="mt-0.5 block truncate text-[9px] font-medium leading-3 text-[#687591]">
                Grup WhatsApp
              </span>
            </span>
          </a>
        </div>
      </section>

      <CalloutSheet
        open={calloutOpen}
        onOpenChange={setCalloutOpen}
        currentMemberId={profile.id}
        callouts={callouts.callouts}
        opponents={callouts.opponents}
        coaches={callouts.coaches}
        onCalloutsChange={(next: MemberCallout[]) =>
          setData((current) =>
            current
              ? {
                  ...current,
                  callouts: { ...current.callouts, callouts: next },
                }
              : current,
          )
        }
      />

      <QrSheet
        open={qrOpen}
        onOpenChange={(open) => {
          setQrOpen(open);
          setQrShown(open);
        }}
        qr={qrResult}
        memberName={profile.name}
        shown={qrShown}
      />

      <Sheet open={notifOpen} onOpenChange={setNotifOpen}>
        <SheetContent
          side="center"
          showCloseButton={false}
          className="max-h-[calc(100svh-2rem)] max-w-[420px] overflow-y-auto overscroll-contain rounded-[2rem] border-0 bg-white px-5 pb-6 pt-5 text-[#101633] shadow-[0_24px_70px_rgba(8,18,74,0.35)]"
        >
          <SheetHeader className="gap-0 p-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SheetTitle className="text-xl font-extrabold tracking-tight">
                  Notifikasi
                </SheetTitle>
                <SheetDescription className="mt-1 text-sm text-[#6d7994]">
                  Pemberitahuan jadwal dan status pengajuan.
                </SheetDescription>
              </div>
              <SheetClose
                render={
                  <button
                    type="button"
                    aria-label="Tutup notifikasi"
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[#2046e9]"
                  />
                }
              >
                <X className="size-5" />
              </SheetClose>
            </div>
          </SheetHeader>

          <div className="mt-4 space-y-2">
            {notifications.length > 0 ? (
              notifications.map((item) => (
                <article
                  key={item.id}
                  className={
                    item.isRead
                      ? "rounded-2xl border border-[#dfe7f5] bg-[#f8faff] p-4"
                      : "rounded-2xl border border-[#c9d7fb] bg-white p-4"
                  }
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold">{item.title}</p>
                      <p className="mt-1 text-[13px] leading-5 text-[#5f6c86]">
                        {item.body}
                      </p>
                      <p className="mt-1.5 text-[11px] text-[#7d88a0]">
                        Dibuat {formatDateTimeId(item.createdAt)}
                        {item.isRead ? "" : " · Belum dibaca"}
                      </p>
                    </div>
                    {!item.isRead ? (
                      <button
                        type="button"
                        disabled={markingId === item.id}
                        onClick={() => void markNotificationRead(item.id)}
                        className="shrink-0 rounded-lg bg-[#eef3ff] px-2.5 py-1.5 text-[10px] font-bold text-[#2046e9] transition-colors hover:bg-[#e2ebff] disabled:cursor-wait disabled:opacity-60"
                      >
                        {markingId === item.id ? "..." : "Dibaca"}
                      </button>
                    ) : null}
                  </div>
                </article>
              ))
            ) : (
              <p className="rounded-2xl bg-[#f5f7ff] px-4 py-5 text-center text-sm text-[#6d7994]">
                Belum ada notifikasi.
              </p>
            )}
          </div>
        </SheetContent>
      </Sheet>

      <UserToast message={notice} onClose={() => setNotice(null)} />
    </UserPageShell>
  );
}
