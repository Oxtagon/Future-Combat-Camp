"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ChartMarker,
  DashboardCard,
  DetailHeader,
  DetailTag,
} from "@/components/watermelon/capitalio-dashboard/components/capitalio/shared";
import { CountUp } from "@/components/unlumen-ui/count-up";
import {
  attendanceMonthly,
  attendanceWeekly,
  incomeSources,
  kpis,
  verificationQueue,
  type Kpi,
} from "@/lib/data/dashboard";
import { formatRupiahCompactRounded } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  AttendanceBarChart,
} from "./charts";
import { AnimatedTextNumbers } from "./animated-text-numbers";
import {
  Badge,
  classStyles,
  EmptyState,
  ErrorState,
  SegmentedPills,
  SkeletonCard,
  TrendChip,
  type ClassKey,
} from "./ui";
import { ChartLegendItem } from "./page-ui";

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
  "visit-student": "var(--fcc-visit-student)",
} as const;

const incomeBars = {
  "membership-general": "bg-fcc-membership-general",
  "membership-student": "bg-fcc-membership-student",
  "visit-general": "bg-fcc-visit-general",
  "visit-student": "bg-fcc-visit-student",
} as const;

export type DashboardState = "ready" | "loading" | "empty" | "error";

const DashboardStateContext = createContext<DashboardState>("ready");

function useDashboardState() {
  return useContext(DashboardStateContext);
}

export function FccDashboard({ state = "ready" }: { state?: DashboardState }) {
  return (
    <DashboardStateContext.Provider value={state}>
      <section className="flex min-h-full flex-col gap-4 p-4 pb-4 md:p-8 md:pb-8">
        <KpiGrid />

        <CardStateView emptyTitle="Belum ada data absensi">
          <AttendanceCard />
        </CardStateView>

        <div className="grid min-w-0 gap-3 lg:grid-cols-2">
          <CardStateView emptyTitle="Belum ada antrean verifikasi">
            <VerificationQueueCard />
          </CardStateView>
          <CardStateView emptyTitle="Belum ada data pemasukan">
            <IncomeSourcesCard />
          </CardStateView>
        </div>
      </section>
    </DashboardStateContext.Provider>
  );
}

function CardStateView({
  children,
  emptyTitle,
  emptyDescription,
}: {
  children: ReactNode;
  emptyTitle: string;
  emptyDescription?: string;
}) {
  const state = useDashboardState();

  if (state === "loading") return <SkeletonCard />;
  if (state === "empty") {
    return (
      <DashboardCard>
        <EmptyState title={emptyTitle} description={emptyDescription} />
      </DashboardCard>
    );
  }
  if (state === "error") {
    return (
      <DashboardCard>
        <ErrorState />
      </DashboardCard>
    );
  }

  return <>{children}</>;
}

function KpiGrid() {
  return (
    <div className="grid min-w-0 grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
      {kpis.map((kpi) => (
        <CardStateView key={kpi.id} emptyTitle={`Belum ada data ${kpi.label}`}>
          <KpiCard kpi={kpi} />
        </CardStateView>
      ))}
    </div>
  );
}

function KpiCard({ kpi }: { kpi: Kpi }) {
  const Icon = kpiIcons[kpi.icon];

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
          <button
            type="button"
            aria-label={`Lihat detail ${kpi.label}`}
            title="Detail tersedia di fase berikutnya"
            className="hidden size-7 items-center justify-center rounded-md text-muted-foreground/60 transition hover:bg-muted hover:text-foreground xl:flex"
          >
            <ArrowUpRight className="size-3.5" />
          </button>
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

function AttendanceCard() {
  const [mode, setMode] = useState<"weekly" | "monthly">("weekly");
  const data = mode === "weekly" ? attendanceWeekly : attendanceMonthly;
  const totals = useMemo(
    () =>
      data.reduce(
        (total, point) => ({
          boxing: total.boxing + point.boxing + point.boxingVisit,
          boxingVisit: total.boxingVisit + point.boxingVisit,
          muayThai: total.muayThai + point.muayThai + point.muayThaiVisit,
          muayThaiVisit: total.muayThaiVisit + point.muayThaiVisit,
        }),
        { boxing: 0, boxingVisit: 0, muayThai: 0, muayThaiVisit: 0 },
      ),
    [data],
  );
  const unit = mode === "weekly" ? "minggu" : "bulan";

  return (
    <DashboardCard>
      <DetailHeader
        title={mode === "weekly" ? "Absensi per minggu" : "Absensi per bulan"}
        subtitle={
          mode === "weekly"
            ? "Empat minggu terakhir · data contoh"
            : "Enam bulan terakhir · data contoh"
        }
      >
        <SegmentedPills
          label="Periode absensi"
          value={mode}
          onChange={setMode}
          options={[
            { value: "weekly", label: "Minggu" },
            { value: "monthly", label: "Bulan" },
          ]}
        />
      </DetailHeader>

      <div className="mt-6">
        <AttendanceBarChart data={data} />
      </div>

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
  classKey: ClassKey;
  total: number;
  visit: number;
  average: number;
  unit: string;
}) {
  const style = classStyles[classKey];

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

function VerificationQueueCard() {
  const total = verificationQueue.reduce((sum, item) => sum + item.count, 0);

  return (
    <DashboardCard>
      <DetailHeader
        title="Antrean verifikasi"
        subtitle="Menunggu tindakan Admin"
      >
        <DetailTag color="var(--fcc-ending)">
          <CountUp to={total} separator="." /> menunggu
        </DetailTag>
      </DetailHeader>

      <div className="mt-4 space-y-2">
        {verificationQueue.map((item) => (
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
              <Button
                type="button"
                variant="secondary"
                size="sm"
                title="Tersedia di Fase 4"
                className="h-7 px-2.5 text-[11px]"
              >
                Buka
              </Button>
            </span>
          </div>
        ))}
      </div>
    </DashboardCard>
  );
}
function IncomeSourcesCard() {
  const total = incomeSources.reduce((sum, source) => sum + source.amount, 0);

  return (
    <DashboardCard>
      <DetailHeader
        title="Pemasukan per sumber"
        subtitle={
          <>
            Total{" "}
            <span className="tabular-nums">
              <CountUp to={total} formatter={formatRupiahCompactRounded} />
            </span>{" "}
            · November 2026
          </>
        }
      />

      <div className="mt-5 space-y-4">
        {incomeSources.map((source) => {
          const percent = (source.amount / total) * 100;

          return (
            <div key={source.id}>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="flex min-w-0 items-center gap-2">
                  <ChartMarker color={incomeColors[source.tone]} />
                  <span className="truncate text-muted-foreground">
                    {source.label}
                  </span>
                </span>
                <span className="shrink-0 font-medium tabular-nums">
                  <CountUp
                    to={source.amount}
                    formatter={formatRupiahCompactRounded}
                  />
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
    </DashboardCard>
  );
}
