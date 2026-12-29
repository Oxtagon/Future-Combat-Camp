"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Distribution1 } from "@/components/dashboardblocks/distribution/distribution-01";
import { CountUp } from "@/components/unlumen-ui/count-up";
import { Badge, DashboardCard, EmptyState, ErrorState, SegmentedPills } from "./ui";
import { ExportButton, PageBottomSpace, PageHeader } from "./page-ui";
import {
  FccScheduleHandler,
  type AdminScheduleChange,
  type AdminScheduleSession,
} from "./schedule-handler";
import { apiGet } from "@/lib/dashboard-client";
import {
  buildClassesAttendanceDay,
  type ClassesAttendanceMemberRecord,
  type ClassesAttendanceTone,
  type ClassesAttendanceVisitRecord,
} from "@/lib/classes-attendance";

type DbClass = { id: string; jenis: string; status: string; _count: { members: number; sessions: number } };
type DbAttendanceApi = {
  id: string;
  status: string;
  member: { name: string };
  session: {
    date: string;
    startTime: string;
    class: { id: string; jenis: string };
  };
};
type DbVisitApi = {
  id: string;
  status: string;
  createdAt: string;
  name: string;
  groupCount: number | null;
  classId: string;
  class: { id: string; jenis: string };
};
type PeriodPoint = { label: string; boxing: number; muayThai: number; visit: number };

const COLOR_BOXING = "#dc2626";
const COLOR_MUAY_THAI = "#2563eb";
const COLOR_VISIT = "#eab308";

const attendanceBadgeClass: Record<ClassesAttendanceTone, string> = {
  boxing: "border-transparent bg-red-500/10 text-red-700",
  "muay-thai": "border-transparent bg-blue-500/10 text-blue-700",
  visit: "border-transparent bg-amber-400/20 text-amber-700",
  neutral: "border-transparent bg-foreground/5 text-muted-foreground",
};

function classKey(jenis: string): "boxing" | "muay-thai" | null {
  const j = jenis.toLowerCase();
  if (j.includes("boxing")) return "boxing";
  if (j.includes("muay") || j.includes("thai")) return "muay-thai";
  return null;
}

function dayLabel(d: Date) {
  const DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
  return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()}`;
}

function iso(d: Date) {
  return d.toISOString().slice(0, 10);
}

function utcAddDays(date: Date, days: number) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + days));
}

export function FccClassesPage() {
  const [classes, setClasses] = useState<DbClass[]>([]);
  const [sessions, setSessions] = useState<AdminScheduleSession[]>([]);
  const [scheduleChanges, setScheduleChanges] = useState<AdminScheduleChange[]>([]);
  const [range, setRange] = useState<"day" | "weekly" | "all">("weekly");
  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);
  const [attendances, setAttendances] = useState<ClassesAttendanceMemberRecord[]>([]);
  const [visits, setVisits] = useState<ClassesAttendanceVisitRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [nowState, setNowState] = useState<Date | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      apiGet<DbClass[]>("/api/admin/classes"),
      apiGet<AdminScheduleSession[]>("/api/admin/sessions"),
      apiGet<AdminScheduleChange[]>("/api/admin/schedule-changes"),
      apiGet<DbAttendanceApi[]>("/api/admin/attendance"),
      apiGet<DbVisitApi[]>("/api/admin/visits"),
    ])
      .then(([cs, nextSessions, nextScheduleChanges, attendanceRows, visitRows]) => {
        if (active) {
          setClasses(cs);
          setSessions(nextSessions);
          setScheduleChanges(nextScheduleChanges);
          setAttendances(
            attendanceRows.map((row) => ({
              id: row.id,
              status: row.status,
              date: new Date(row.session.date),
              jenis: row.session.class.jenis,
              startTime: row.session.startTime,
              memberName: row.member.name,
            })),
          );
          setVisits(
            visitRows.map((row) => ({
              id: row.id,
              status: row.status,
              createdAt: new Date(row.createdAt),
              name: row.name,
              groupCount: row.groupCount,
            })),
          );
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : "Gagal memuat data kelas.");
          setLoading(false);
        }
      })
      .finally(() => {
        if (active) setNowState(new Date());
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  async function refreshScheduleData() {
    const [nextSessions, nextScheduleChanges] = await Promise.all([
      apiGet<AdminScheduleSession[]>("/api/admin/sessions"),
      apiGet<AdminScheduleChange[]>("/api/admin/schedule-changes"),
    ]);
    setSessions(nextSessions);
    setScheduleChanges(nextScheduleChanges);
  }

  const now = nowState ?? new Date(0);
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const todayIso = iso(today);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const monthEnd = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() + 1, 1));

  const approvedAttendances = attendances.filter((row) => row.status === "APPROVED");
  const approvedVisits = visits.filter((row) => row.status === "APPROVED");
  const totalMembers = classes.reduce((sum, item) => sum + item._count.members, 0);
  const attendanceMonth = approvedAttendances.filter(
    (row) => row.date >= monthStart && row.date < monthEnd,
  ).length;

  function countPeriod(start: Date, end: Date): Omit<PeriodPoint, "label"> {
    const periodAttendances = approvedAttendances.filter(
      (row) => row.date >= start && row.date < end,
    );
    return {
      boxing: periodAttendances.filter((row) => classKey(row.jenis) === "boxing").length,
      muayThai: periodAttendances.filter((row) => classKey(row.jenis) === "muay-thai").length,
      visit: approvedVisits.filter((row) => row.createdAt >= start && row.createdAt < end).length,
    };
  }

  const daily: PeriodPoint[] = [];
  const dailyDates: string[] = [];
  const monday = utcAddDays(today, -((today.getUTCDay() + 6) % 7));
  for (let i = 0; i < 7; i += 1) {
    const start = utcAddDays(monday, i);
    dailyDates.push(iso(start));
    daily.push({ label: dayLabel(start), ...countPeriod(start, utcAddDays(start, 1)) });
  }

  const weekly: PeriodPoint[] = [];
  for (let i = 3; i >= 0; i -= 1) {
    const end = utcAddDays(today, -i * 7);
    const start = utcAddDays(end, -6);
    weekly.push({ label: `M${4 - i}`, ...countPeriod(start, utcAddDays(end, 1)) });
  }

  const monthly: PeriodPoint[] = [];
  for (let i = 0; i < 6; i += 1) {
    const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - (5 - i), 1));
    const end = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - (4 - i), 1));
    monthly.push({
      label: new Intl.DateTimeFormat("id-ID", { month: "short", timeZone: "UTC" }).format(start),
      ...countPeriod(start, end),
    });
  }

  const data = range === "day" ? daily : range === "weekly" ? weekly : monthly;
  const rangeMeta =
    range === "day"
      ? { label: "Minggu ini", period: "harian" }
      : range === "weekly"
        ? { label: "4 minggu terakhir", period: "mingguan" }
        : { label: "6 bulan terakhir", period: "bulanan" };
  const chartTotal = data.reduce((sum, point) => sum + point.boxing + point.muayThai + point.visit, 0);
  const chartTitle = "Absensi Boxing, Muay Thai, dan Visit";
  const periodOptions: { value: "day" | "weekly" | "all"; label: string }[] = [
    { value: "day", label: "Hari" },
    { value: "weekly", label: "Minggu" },
    { value: "all", label: "Semua bulan" },
  ];

  if (loading || !nowState) return <SkeletonPage2 />;
  if (loadError) {
    return (
      <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
        <PageHeader title="Kelas dan sesi" subtitle="Data kelas dari database" />
        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <ErrorState title={loadError} description="Periksa koneksi lalu coba lagi." />
          <Button
            type="button"
            className="mt-4 h-12 w-full rounded-full text-sm font-medium"
            onClick={() => {
              setLoading(true);
              setLoadError(null);
              setReloadKey((key) => key + 1);
            }}
          >
            Coba lagi
          </Button>
        </DashboardCard>
      </section>
    );
  }
  if (classes.length === 0) {
    return (
      <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
        <PageHeader title="Kelas dan sesi" subtitle="Data kelas dari database" />
        <DashboardCard className="min-w-0 rounded-[var(--radius)] border-0 p-5 shadow-fcc md:p-6">
          <EmptyState
            title="Belum ada kelas"
            description="Kelas yang tersedia di database akan tampil di sini."
          />
        </DashboardCard>
      </section>
    );
  }

  const attendanceDay = buildClassesAttendanceDay({
    attendances,
    visits,
    sessions,
    now,
    dayIso: selectedDayIso,
  });
  const hasAttendanceRows = attendanceDay.slots.some((slot) => slot.items.length > 0);
  const activeDayIso = selectedDayIso ?? iso(attendanceDay.day);
  const selectedPointIndex =
    range === "day" ? dailyDates.indexOf(activeDayIso) : undefined;

  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <PageHeader
        title="Kelas dan sesi"
        subtitle="Boxing & Muay Thai"
        action={<ExportButton label="Unduh rekap (PDF/CSV)" />}
      />

      <DashboardCard className="min-w-0 rounded-[1.5rem] border-0 p-4 shadow-fcc sm:rounded-[1.75rem] sm:p-5 md:p-6">
        <div className="grid grid-cols-2">
          <div className="min-w-0 pr-4">
            <p className="text-xs text-muted-foreground sm:text-sm">Member Boxing & Muay Thai</p>
            <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums sm:mt-2 sm:text-4xl">
              <CountUp to={totalMembers} separator="." />
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground sm:text-xs">member terdaftar</p>
          </div>
          <div className="min-w-0 border-l border-border/60 pl-4">
            <p className="text-xs text-muted-foreground sm:text-sm">Absensi bulan ini</p>
            <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums sm:mt-2 sm:text-4xl">
              <CountUp to={attendanceMonth} separator="." />
            </p>
            <p className="mt-1 text-[10px] text-muted-foreground sm:text-xs">
              rata-rata <CountUp to={Math.round(attendanceMonth / 4)} separator="." className="tabular-nums" /> per minggu
            </p>
          </div>
        </div>
      </DashboardCard>

      <div className="min-w-0 overflow-hidden rounded-[1.5rem] bg-card shadow-fcc sm:rounded-[1.75rem]">
        {chartTotal > 0 ? (
          <Distribution1
            className="rounded-none border-0 shadow-none ring-0"
            title={chartTitle}
            description={`${rangeMeta.label} · ${chartTotal} absensi dari ${data.length} periode ${rangeMeta.period}${range === "day" ? " · Klik tanggal untuk melihat absensi" : ""}`}
            action={
              <SegmentedPills
                label="Periode absensi"
                value={range}
                onChange={setRange}
                options={periodOptions}
              />
            }
            labels={data.map((point) => point.label)}
            series={[
              {
                key: "boxing",
                label: "Boxing",
                color: COLOR_BOXING,
                values: data.map((point) => point.boxing),
              },
              {
                key: "muayThai",
                label: "Muay Thai",
                color: COLOR_MUAY_THAI,
                values: data.map((point) => point.muayThai),
              },
              {
                key: "visit",
                label: "Visit",
                color: COLOR_VISIT,
                values: data.map((point) => point.visit),
              },
            ]}
            unit="absensi"
            onPointClick={
              range === "day"
                ? (index) => {
                    const nextDay = dailyDates[index];
                    if (nextDay) setSelectedDayIso(nextDay);
                  }
                : undefined
            }
            selectedPointIndex={selectedPointIndex}
          />
        ) : (
          <div className="min-w-0 p-4 sm:p-5 md:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <h3 className="text-xl font-medium">{chartTitle}</h3>
                <p className="text-sm text-muted-foreground">
                  {rangeMeta.label} · {rangeMeta.period}
                </p>
              </div>
              <SegmentedPills
                label="Periode absensi"
                value={range}
                onChange={setRange}
                options={periodOptions}
              />
            </div>
            <div className="mt-4">
              <EmptyState
                title="Belum ada absensi"
                description={`Data absensi ${rangeMeta.label.toLowerCase()} akan tampil di sini.`}
              />
            </div>
          </div>
        )}

        <div className="min-w-0 border-t border-border p-4 sm:p-5 md:p-6">
          <header className="space-y-1">
            <h3 className="text-lg font-semibold tracking-tight sm:text-xl">
              Absensi {dayLabel(attendanceDay.day)}
            </h3>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {attendanceDay.totalPeople} orang
            </p>
          </header>
          {hasAttendanceRows ? (
            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {attendanceDay.slots.map((slot) => (
                <article
                  key={slot.key}
                  className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card"
                >
                  <header className="flex items-center justify-between gap-3 px-4 py-3">
                    <h4 className="text-sm font-semibold">{slot.title}</h4>
                    <span className="text-sm font-semibold tabular-nums">
                      {slot.people} orang
                    </span>
                  </header>
                  {slot.items.length > 0 ? (
                    <ul className="border-t border-border">
                      {slot.items.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5 last:border-b-0"
                        >
                          <span className="min-w-0 break-words text-sm">{item.name}</span>
                          <Badge
                            tone="neutral"
                            className={`shrink-0 rounded-full ${attendanceBadgeClass[item.tone]}`}
                          >
                            {item.badge}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">
                      Belum ada peserta
                    </p>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                title="Belum ada absensi"
                description="Absensi member dan visit yang disetujui akan tampil di sini."
              />
            </div>
          )}
        </div>
      </div>

      <FccScheduleHandler
        classes={classes}
        sessions={sessions}
        changes={scheduleChanges}
        todayIso={todayIso}
        onRefresh={refreshScheduleData}
      />

      <PageBottomSpace />
    </section>
  );
}

function SkeletonPage2() {
  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-8 md:p-8">
      <DashboardCard className="min-h-64 animate-pulse">
        <div className="space-y-4">
          <div className="h-5 w-1/3 rounded bg-muted" />
          <div className="h-10 w-1/2 rounded bg-muted" />
          <div className="h-24 rounded bg-muted" />
        </div>
      </DashboardCard>
    </section>
  );
}
