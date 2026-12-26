"use client";

import { useEffect, useState } from "react";
import { ArrowDownRight, CalendarDays, Users, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ChartMarker,
  DashboardCard,
  DetailHeader,
  DetailTag,
} from "@/components/watermelon/capitalio-dashboard/components/capitalio/shared";
import { CountUp } from "@/components/unlumen-ui/count-up";
import { formatRupiahCompactRounded } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AttendanceBarChart } from "./charts";
import { AnimatedTextNumbers } from "./animated-text-numbers";
import {
  Badge,
  EmptyState,
  ErrorState,
  SegmentedPills,
  SkeletonCard,
  TrendChip,
} from "./ui";
import { ChartLegendItem } from "./page-ui";
import { apiGet } from "@/lib/dashboard-client";

const kpiIcons = {
  members: Users,
  attendance: CalendarDays,
  income: Wallet,
  expense: ArrowDownRight,
} as const;

const kpiTones = {
  green: "bg-fcc-active/10 text-fcc-active",
  blue: "bg-fcc-muaythai/10 text-fcc-muaythai",
  teal: "bg-fcc-income/10 text-fcc-income",
  orange: "bg-fcc-expense/10 text-fcc-expense",
} as const;

const queueColors = {
  purple: "var(--fcc-visit-general)",
  blue: "var(--fcc-muaythai)",
  orange: "var(--fcc-expense)",
} as const;

const incomeColors = {
  "membership-general": "var(--fcc-membership-general)",
  "membership-student": "var(--fcc-membership-student)",
  "visit-general": "var(--fcc-visit-general)",
} as const;

const incomeBars = {
  "membership-general": "bg-fcc-membership-general",
  "membership-student": "bg-fcc-membership-student",
  "visit-general": "bg-fcc-visit-general",
} as const;

type AttendancePoint = {
  label: string;
  boxing: number;
  boxingVisit: number;
  muayThai: number;
  muayThaiVisit: number;
};

type VerificationQueue = {
  id: string;
  label: string;
  count: number;
  tone: "purple" | "blue" | "orange";
};

type IncomeSource = {
  id: string;
  label: string;
  amount: number;
  tone: "membership-general" | "membership-student" | "visit-general";
};

type Kpi = {
  id: string;
  label: string;
  value: number;
  valueKind: "number" | "currency";
  change: number;
  trend: "up" | "down";
  detail: string;
  icon: "members" | "attendance" | "income" | "expense";
  tone: "green" | "blue" | "teal" | "orange";
};

type DashboardData = {
  period: string;
  kpis: Kpi[];
  attendanceDaily: AttendancePoint[];
  attendanceWeekly: AttendancePoint[];
  attendanceMonthly: AttendancePoint[];
  verificationQueue: VerificationQueue[];
  incomeSources: IncomeSource[];
};

type State = "ready" | "loading" | "error";

export function FccDashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [state, setState] = useState<State>("loading");
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    apiGet<DashboardData>("/api/admin/dashboard")
      .then((d) => {
        if (active) {
          setData(d);
          setState("ready");
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setState("error");
          setError(err instanceof Error ? err.message : "Gagal memuat dashboard.");
        }
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <section className="flex min-h-full flex-col gap-4 p-4 pb-4 md:p-8 md:pb-8">
      {state === "loading" ? (
        <SkeletonCard />
      ) : state === "error" ? (
        <DashboardCard>
          <ErrorState title={error ?? "Gagal memuat data"} description="Periksa koneksi lalu coba lagi." />
          <Button
            type="button"
            className="mt-4 h-12 w-full rounded-full text-sm font-medium"
            onClick={() => {
              setState("loading");
              setError(null);
              setReloadKey((key) => key + 1);
            }}
          >
            Coba lagi
          </Button>
        </DashboardCard>
      ) : (
        <>
          <KpiGrid kpis={data!.kpis} />

          <AttendanceCard
            daily={data!.attendanceDaily}
            weekly={data!.attendanceWeekly}
            monthly={data!.attendanceMonthly}
          />

          <div className="grid min-w-0 gap-3 lg:grid-cols-2">
            <VerificationQueueCard queue={data!.verificationQueue} />
            <IncomeSourcesCard sources={data!.incomeSources} period={data!.period} />
          </div>
        </>
      )}
    </section>
  );
}

function KpiGrid({ kpis }: { kpis: Kpi[] }) {
  return (
    <div className="grid min-w-0 grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
      {kpis.map((kpi) => (
        <KpiCard key={kpi.id} kpi={kpi} />
      ))}
    </div>
  );
}

function KpiCard({ kpi }: { kpi: Kpi }) {
  const Icon = kpiIcons[kpi.icon as keyof typeof kpiIcons];

  return (
    <DashboardCard className="flex flex-col gap-2.5 p-2.5 sm:gap-4 sm:p-4">
      <div className="flex items-start justify-between gap-1.5 sm:gap-3">
        <p className="min-w-0 flex-1 truncate text-[11px] leading-4 sm:text-base sm:leading-6">
          {kpi.label}
        </p>
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <span
            className={cn(
              "flex size-6 items-center justify-center rounded-lg sm:size-8",
              kpiTones[kpi.tone],
            )}
          >
            <Icon className="size-3 sm:size-4" />
          </span>
        </div>
      </div>
      <div className="space-y-1.5 sm:space-y-2">
        <div className="flex flex-wrap items-end gap-1 sm:gap-2">
          <p className="text-xl font-bold leading-none tracking-normal tabular-nums sm:text-3xl">
            <CountUp
              to={kpi.value}
              separator="."
              formatter={
                kpi.valueKind === "currency"
                  ? formatRupiahCompactRounded
                  : undefined
              }
            />
          </p>
          <TrendChip value={kpi.change} trend={kpi.trend} />
        </div>
        <p className="text-[10px] leading-tight text-muted-foreground sm:text-xs">
          <AnimatedTextNumbers text={kpi.detail} />
        </p>
      </div>
    </DashboardCard>
  );
}

function AttendanceCard({
  daily,
  weekly,
  monthly,
}: {
  daily: AttendancePoint[];
  weekly: AttendancePoint[];
  monthly: AttendancePoint[];
}) {
  const [mode, setMode] = useState<"daily" | "weekly" | "monthly">("weekly");
  const data = mode === "daily" ? daily : mode === "weekly" ? weekly : monthly;
  const totals = data.reduce(
    (t, p) => ({
      boxing: t.boxing + p.boxing + p.boxingVisit,
      boxingVisit: t.boxingVisit + p.boxingVisit,
      muayThai: t.muayThai + p.muayThai + p.muayThaiVisit,
      muayThaiVisit: t.muayThaiVisit + p.muayThaiVisit,
    }),
    { boxing: 0, boxingVisit: 0, muayThai: 0, muayThaiVisit: 0 },
  );
  const unit = mode === "daily" ? "hari" : mode === "weekly" ? "minggu" : "bulan";
  const empty = totals.boxing + totals.muayThai + totals.boxingVisit + totals.muayThaiVisit === 0;
  const title =
    mode === "daily" ? "Absensi per hari" : mode === "weekly" ? "Absensi per minggu" : "Absensi per bulan";
  const subtitle =
    mode === "daily"
      ? "Senin–Minggu minggu ini · data dari database"
      : mode === "weekly"
        ? "Per minggu bulan ini · data dari database"
        : "Enam bulan terakhir · data dari database";

  return (
    <DashboardCard>
      <DetailHeader title={title} subtitle={subtitle}>
        <SegmentedPills
          label="Periode absensi"
          value={mode}
          onChange={setMode}
          options={[
            { value: "daily", label: "Hari" },
            { value: "weekly", label: "Minggu" },
            { value: "monthly", label: "Bulan" },
          ]}
        />
      </DetailHeader>
      {empty ? (
        <EmptyState title="Belum ada data absensi" description="Absensi dan visit akan tampil di sini setelah ada data verifikasi." />
      ) : (
        <>
          <div className="mt-6"><AttendanceBarChart data={data} /></div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-5">
            <ChartLegendItem color="var(--fcc-boxing)" label="Boxing" />
            <ChartLegendItem color="var(--fcc-muaythai)" label="Muay Thai" />
            <ChartLegendItem color="var(--fcc-visit-general)" label="Visit" />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <AttendanceSummary
              classKey="boxing"
              total={totals.boxing}
              visit={totals.boxingVisit}
              average={Math.round(totals.boxing / data.length)}
              unit={unit}
            />
            <AttendanceSummary
              classKey="muay-thai"
              total={totals.muayThai}
              visit={totals.muayThaiVisit}
              average={Math.round(totals.muayThai / data.length)}
              unit={unit}
            />
          </div>
        </>
      )}
    </DashboardCard>
  );
}

function AttendanceSummary({
  classKey,
  total,
  visit,
  average,
  unit,
}: {
  classKey: "boxing" | "muay-thai";
  total: number;
  visit: number;
  average: number;
  unit: string;
}) {
  const style =
    classKey === "boxing"
      ? { label: "Boxing", color: "var(--fcc-boxing)" }
      : { label: "Muay Thai", color: "var(--fcc-muaythai)" };

  return (
    <div className="rounded-lg border border-border bg-foreground/5 p-3">
      <div className="flex items-center gap-2 text-xs font-medium">
        <ChartMarker color={style.color} />
        {style.label}
      </div>
      <div className="mt-2 flex items-baseline gap-2">
        <span className="text-xl font-semibold tracking-normal tabular-nums">
          <CountUp to={total} separator="." />
        </span>
        <span className="text-[11px] text-muted-foreground">total</span>
      </div>
      <p className="mt-0.5 text-[11px] text-muted-foreground">
        Rata-rata <CountUp to={average} separator="." /> / {unit} · termasuk{" "}
        <CountUp to={visit} separator="." /> visit
      </p>
    </div>
  );
}

function VerificationQueueCard({ queue }: { queue: VerificationQueue[] }) {
  const total = queue.reduce((sum, item) => sum + item.count, 0);

  return (
    <DashboardCard>
      <DetailHeader title="Antrean verifikasi" subtitle="Menunggu tindakan Admin">
        <DetailTag color="var(--fcc-ending)">
          <CountUp to={total} separator="." /> menunggu
        </DetailTag>
      </DetailHeader>
      {total === 0 ? (
        <EmptyState title="Belum ada antrean verifikasi" description="Pendaftaran, perpanjangan, private training, dan izin latihan yang menunggu akan tampil di sini." />
      ) : (
        <div className="mt-4 space-y-2">
          {queue.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-foreground/5 p-3"
            >
              <span className="flex min-w-0 items-center gap-2 text-xs font-medium">
                <ChartMarker color={queueColors[item.tone]} />
                <span className="truncate">{item.label}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2">
                <Badge tone="neutral">
                  <CountUp to={item.count} separator="." />
                </Badge>
              </span>
            </div>
          ))}
        </div>
      )}
    </DashboardCard>
  );
}

function IncomeSourcesCard({
  sources,
  period,
}: {
  sources: IncomeSource[];
  period: string;
}) {
  const total = sources.reduce((sum, s) => sum + s.amount, 0);

  return (
    <DashboardCard>
      <DetailHeader title="Pemasukan per sumber">
        <>
          Total <span className="tabular-nums"><CountUp to={total} formatter={formatRupiahCompactRounded} /></span> ·
          {period}
        </>
      </DetailHeader>
      {total === 0 ? (
        <EmptyState title="Belum ada data pemasukan" description="Transaksi membership dan visit yang lunas akan tampil di sini." />
      ) : (
        <div className="mt-5 space-y-4">
          {sources.map((source) => {
            const percent = (source.amount / total) * 100;
            return (
              <div key={source.id}>
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="flex min-w-0 items-center gap-2">
                    <ChartMarker color={incomeColors[source.tone]} />
                    <span className="truncate text-muted-foreground">{source.label}</span>
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    <CountUp to={source.amount} formatter={formatRupiahCompactRounded} />
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-foreground/[0.07]">
                  <div
                    className={cn("h-full rounded-full", incomeBars[source.tone])}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </DashboardCard>
  );
}
