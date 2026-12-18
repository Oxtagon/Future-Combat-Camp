"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Bell, Flame, QrCode, ShieldCheck, Users, X } from "lucide-react";
import { QrSheet } from "@/components/fcc/user/qr-sheet";
import { UserHomeSkeleton } from "@/components/fcc/user/user-home-skeleton";
import { UserPageShell, UserToast } from "@/components/fcc/user/user-shell";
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
import { useUserPageLoading } from "@/hooks/use-user-page-loading";
import { formatDateLongId, parseIsoDate } from "@/lib/date";
import {
  userClassChanges,
  userMember,
  userNotifications,
  userSessions,
  userToday,
  userWeek,
  userWeekSummary,
} from "@/lib/data/user";

const sessionOptions: PaymentMethod[] = userSessions.map((option) => ({
  id: option.id,
  label: option.label,
  description: option.time,
  icon: <Flame className="size-[18px]" strokeWidth={1.8} />,
}));

const calendarToday = parseIsoDate(userToday.iso) ?? new Date(2026, 11, 9);
const calendarMonthStart = new Date(
  calendarToday.getFullYear(),
  calendarToday.getMonth(),
  1,
);
const calendarDaysInMonth = new Date(
  calendarToday.getFullYear(),
  calendarToday.getMonth() + 1,
  0,
).getDate();
const calendarMonthLabel = new Intl.DateTimeFormat("id-ID", {
  month: "long",
  year: "numeric",
}).format(calendarToday);
const calendarSessionDates = userWeek
  .filter((day) => day.hasSession)
  .map(
    (day) =>
      new Date(
        calendarToday.getFullYear(),
        calendarToday.getMonth(),
        Number(day.date),
      ),
  );

function hasCalendarSession(date: Date) {
  return calendarSessionDates.some(
    (sessionDate) => sessionDate.getTime() === date.getTime(),
  );
}

export default function UserHomePage() {
  const [selectedSession, setSelectedSession] = useState(0);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    calendarToday,
  );
  const calendarScrollRef = useRef<HTMLDivElement>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const isLoading = useUserPageLoading();
  const session = userSessions[selectedSession];

  useEffect(() => {
    if (isLoading) return;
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
  }, [isLoading]);

  if (isLoading) {
    return (
      <UserPageShell>
        <UserHomeSkeleton />
      </UserPageShell>
    );
  }

  return (
    <UserPageShell className="">
      <section className="px-6 pb-3 pt-4 text-white">
        <div className="sticky top-0 z-50 relative flex items-center justify-between gap-3 rounded-[1.75rem] border border-white/25 bg-white/10 px-3.5 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_18px_40px_rgba(8,18,74,0.16)] backdrop-blur-sm backdrop-saturate-150">
          <div className="min-w-0">
            <p className="font-mono text-[8px] font-light uppercase leading-none tracking-[0.1em] text-white">Selamat sore</p>
            <h1 className="mt-0 truncate text-lg font-semibold leading-none tracking-tight">{userMember.name}</h1>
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
            <span className="absolute right-1 top-1 size-2.5 rounded-full border-2 border-[#415ae8] bg-[#ff4d5f]" />
          </button>
        </div>

        <MiniCalendar
          value={selectedDate}
          onValueChange={(date) => {
            if (date) setSelectedDate(date);
          }}
          defaultStartDate={calendarMonthStart}
          days={calendarDaysInMonth}
          aria-label="Kalender bulan ini"
          className="mt-4 w-full min-w-0 flex-col items-stretch gap-1 rounded-[1.5rem] border border-white/20 bg-white/[0.08] px-1.5 py-1.5 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_24px_50px_rgba(8,18,74,0.18)] backdrop-blur-sm backdrop-saturate-150"
        >
          <p className="px-2 pt-0.5 text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-white/70">
            {calendarMonthLabel}
          </p>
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
                />
              )}
            </MiniCalendarDays>
          </div>
        </MiniCalendar>

        <div className="mt-3 rounded-[1.75rem] border border-white/25 bg-white/10 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_24px_50px_rgba(8,18,74,0.18)] backdrop-blur-sm backdrop-saturate-150">
          <div className="flex items-start justify-between gap-3">
            <p className="text-[13px] font-semibold">Minggu Ini</p>
            <span className="flex items-center gap-1.5 rounded-full bg-[#c8f5d9] px-2.5 py-0.5 text-[10px] font-bold text-[#187544]">
              <span className="size-1.5 rounded-full bg-[#20a35b]" />
              Member aktif
            </span>
          </div>

          <div className="mt-2.5 flex items-end gap-2.5">
            <span className="text-[2.75rem] font-extrabold leading-[0.8] tracking-tight">{userWeekSummary.sessions}</span>
            <span className="pb-0.5 text-base font-medium text-white/85">sesi latihan</span>
          </div>

          <div className="mt-4 border-t border-white/25" />

          <div className="mt-3 grid grid-cols-3 divide-x divide-white/20 text-center">
            <div>
              <p className="text-xl font-bold">{userWeekSummary.today}</p>
              <p className="mt-1 text-[11px] text-white/80">Hari ini</p>
            </div>
            <div>
              <p className="text-xl font-bold">{userWeekSummary.upcoming}</p>
              <p className="mt-1 text-[11px] text-white/80">Mendatang</p>
            </div>
            <div>
              <p className="text-xl font-bold">{userMember.remainingSessions}</p>
              <p className="mt-1 text-[11px] text-white/80">Sisa dari {userMember.totalSessions}</p>
            </div>
          </div>
        </div>
      </section>

      <section className="relative z-10 flex flex-1 flex-col rounded-t-[2.75rem] bg-white px-8 pb-[4.5rem] pt-4 text-[#101633]">
        {userClassChanges.length > 0 ? (
          <div className="mb-3 space-y-2">
            {userClassChanges.map((change) => (
              <Link
                key={change.id}
                href="/user/jadwal"
                className="block rounded-[1.25rem] border border-[#efd394] bg-[#fff5dc] p-3 text-[#6b4f12] transition-colors hover:bg-[#ffefc8]"
              >
                <p className="text-[11px] font-extrabold uppercase tracking-wide">
                  {change.type} · {formatDateLongId(change.date)} ·{" "}
                  {change.sessionLabel}
                </p>
                <p className="mt-1 text-[12px] font-medium leading-5">
                  {change.type === "PINDAH JADWAL" && change.replacementDate
                    ? `Pindah ke ${formatDateLongId(change.replacementDate)}${
                        change.replacementSessionLabel
                          ? ` · ${change.replacementSessionLabel}`
                          : ""
                      }. `
                    : "Sesi libur. "}
                  Alasan: {change.reason}. Lihat jadwal →
                </p>
              </Link>
            ))}
          </div>
        ) : null}

        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-extrabold tracking-tight">Pilih sesi hari ini</h2>
          <p className="shrink-0 pt-1 text-right text-[12px] leading-4 text-[#73809c]">{userToday.shortDate}</p>
        </div>

        <PaymentMethods
          methods={sessionOptions}
          value={session.id}
          onValueChange={(id) => {
            const nextIndex = userSessions.findIndex((option) => option.id === id);
            if (nextIndex >= 0) setSelectedSession(nextIndex);
          }}
          aria-label="Pilih sesi hari ini"
          className="mt-3"
        />

        <div className="mt-3 rounded-[1.5rem] bg-[#f5f7ff] p-2.5">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-extrabold tracking-tight">Muay Thai · {session.label}</p>
            <p className="shrink-0 pt-1 text-[10px] text-[#687591]">Absen {session.attendanceWindow}</p>
          </div>

          <button
            type="button"
            onClick={() => setQrOpen(true)}
            className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-800 text-sm font-bold text-white shadow-[0_12px_26px_rgba(32,70,233,0.32)] transition-transform active:translate-y-px">
            <QrCode className="size-4" />
            Tampilkan QR absen
          </button>

          <p className="mt-2 flex items-center gap-2 text-[10px] text-[#687591]">
            <ShieldCheck className="size-3.5 shrink-0" />
            Admin akan scan QR kamu saat tiba
          </p>
        </div>

        <div className="mt-4 rounded-[1.5rem] border border-[#efd394] bg-[#fff5dc] p-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[13px] font-extrabold leading-5">Member berakhir {userMember.membershipEnds}</p>
              <p className="mt-0.5 text-[10px] leading-4 text-[#7a642e]">Sisa {userMember.remainingDays} hari · perpanjang sebelum habis</p>
            </div>
            <Link href="/user/perpanjang" className="shrink-0 rounded-lg bg-blue-800 px-3 py-2 text-[10px] font-bold text-white shadow-[0_8px_18px_rgba(32,70,233,0.22)] transition-transform active:translate-y-px">
              Perpanjang
            </Link>
          </div>

          <div className="mt-2.5 h-1.5 rounded-full bg-[#e9d7a1]">
            <div className="h-1.5 rounded-full bg-[#a77a00]" style={{ width: `${userMember.membershipProgress}%` }} />
          </div>
        </div>

        <div className="mt-3 flex items-center gap-3 rounded-[1.5rem] border border-[#c9d7fb] bg-[#eef3ff] p-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-800 text-white">
            <Users className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-extrabold leading-5">Join komunitas FCC</p>
            <p className="text-[10px] leading-4 text-[#687591]">Info latihan dan event di grup member</p>
          </div>
          <button
            type="button"
            onClick={() => setNotice("Tautan komunitas belum tersedia.")}
            className="shrink-0 rounded-lg bg-blue-800 px-3 py-2 text-[10px] font-bold text-white shadow-[0_8px_18px_rgba(32,70,233,0.22)] transition-transform active:translate-y-px">
            Gabung
          </button>
        </div>
      </section>

      <UserToast message={notice} onClose={() => setNotice(null)} />
      <QrSheet open={qrOpen} onOpenChange={setQrOpen} session={session} />

      <Sheet open={notifOpen} onOpenChange={setNotifOpen}>
        <SheetContent
          side="center"
          showCloseButton={false}
          className="max-w-[420px] rounded-[2rem] border-0 bg-white px-5 pb-6 pt-5 text-[#101633] shadow-[0_24px_70px_rgba(8,18,74,0.35)]"
        >
          <SheetHeader className="gap-0 p-0">
            <div className="flex items-start justify-between gap-3">
              <div>
                <SheetTitle className="text-xl font-extrabold tracking-tight">
                  Notifikasi
                </SheetTitle>
                <SheetDescription className="mt-1 text-sm text-[#6d7994]">
                  Pemberitahuan jadwal dan status pengajuan (data contoh).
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
            {userNotifications.length > 0 ? (
              userNotifications.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl border border-[#dfe7f5] bg-[#f8faff] p-4"
                >
                  <p className="text-sm font-extrabold">{item.title}</p>
                  <p className="mt-1 text-[13px] leading-5 text-[#5f6c86]">
                    {item.body}
                  </p>
                  <p className="mt-1.5 text-[11px] text-[#7d88a0]">
                    {item.meta}
                  </p>
                </article>
              ))
            ) : (
              <p className="rounded-2xl bg-[#f5f7ff] px-4 py-5 text-center text-sm text-[#6d7994]">
                Belum ada notifikasi baru.
              </p>
            )}
          </div>
        </SheetContent>
      </Sheet>
    </UserPageShell>
  );
}