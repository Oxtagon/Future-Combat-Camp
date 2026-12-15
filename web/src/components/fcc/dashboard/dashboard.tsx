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
import {
  attendanceMonthly,
  attendanceWeekly,
  expiringMembers,
  incomeSources,
  kpis,
  sessionCapacity,
  verificationQueue,
  type Kpi,
} from "@/lib/data/dashboard";
import { formatNumber, formatRupiahCompact } from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  AttendanceBarChart,
} from "./charts";
import {
  AvatarInitials,
  Badge,
  classStyles,
  EmptyState,
  ErrorState,
  ProgressBar,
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

        <div className="grid min-w-0 gap-3 xl:grid-cols-[1.15fr_0.85fr]">
          <CardStateView emptyTitle="Belum ada data absensi">
            <AttendanceCard />
          </CardStateView>
          <CardStateView emptyTitle="Belum ada data kapasitas sesi">
            <CapacityCard />
          </CardStateView>
        </div>

        <div className="grid min-w-0 gap-3 lg:grid-cols-2 xl:grid-cols-3">
          <CardStateView emptyTitle="Belum ada antrean verifikasi">
            <VerificationQueueCard />
          </CardStateView>
          <CardStateView emptyTitle="Belum ada data pemasukan">
            <IncomeSourcesCard />
          </CardStateView>
          <CardStateView emptyTitle="Tidak ada member yang segera berakhir">
            <ExpiringMembersCard />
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
    <div className="grid min-w-0 gap-3 md:grid-cols-2 xl:grid-cols-4">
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
  const value =
    kpi.valueKind === "currency"
      ? formatRupiahCompact(kpi.value)
      : formatNumber(kpi.value);

  return (
    <DashboardCard className="flex flex-col gap-3 p-3 sm:gap-4 sm:p-4">
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        <p className="min-w-0 flex-1 truncate text-xs leading-4 sm:text-base sm:leading-6">
          {kpi.label}
        </p>
        <div className="flex shrink-0 items-center gap-1.5">
          <span
            className={cn(
              "flex size-7 items-center justify-center rounded-lg sm:size-8",
              kpiTones[kpi.tone],
            )}
          >
            <Icon className="size-3.5 sm:size-4" />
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

      <div className="space-y-2">
        <div className="flex flex-wrap items-end gap-1.5 sm:gap-2">
          <p className="text-2xl font-bold leading-none tracking-normal sm:text-3xl">
            {value}
          </p>
          <TrendChip value={kpi.change} trend={kpi.trend} />
        </div>
        <p className="text-[10px] leading-tight text-muted-foreground sm:text-xs">
          {kpi.detail}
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
        <span className="text-xl font-semibold tracking-normal">
          {formatNumber(total)}
        </span>
        <span className="text-[11px] text-muted-foreground">total</span>
      </div>
      <p className="mt-0.5 text-[11px] text-muted-foreground">
        Rata-rata {formatNumber(average)} / {unit} · termasuk{" "}
        {formatNumber(visit)} visit
      </p>
    </div>
  );
}

function CapacityCard() {
  const totalFilled = sessionCapacity.reduce(
    (sum, session) => sum + session.filled,
    0,
  );
  const totalCapacity = sessionCapacity.reduce(
    (sum, session) => sum + session.capacity,
    0,
  );
  const percent = Math.round((totalFilled / totalCapacity) * 100);

  return (
    <DashboardCard>
      <DetailHeader
        title="Kapasitas sesi hari ini"
        subtitle="Empat sesi · maksimal 20 per sesi"
      >
        <DetailTag color="var(--fcc-muaythai)">{percent}% terisi</DetailTag>
      </DetailHeader>

      <div className="mt-6 flex items-end gap-3">
        <span className="text-4xl font-bold leading-none tracking-normal">
          {percent}%
        </span>
        <span className="mb-1 text-xs text-muted-foreground">
          terisi · {totalFilled} dari {totalCapacity} tempat
        </span>
      </div>

      <div className="mt-6 space-y-4">
        {sessionCapacity.map((session) => {
          const style = classStyles[session.classKey];
          const isFull = session.filled === session.capacity;

          return (
            <div key={session.id}>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="flex min-w-0 items-center gap-2">
                  <ChartMarker color={style.color} />
                  <span className="truncate font-medium">{session.label}</span>
                  <span className="hidden shrink-0 text-muted-foreground sm:inline">
                    {session.time}
                  </span>
                </span>
                <span className="flex shrink-0 items-center gap-2">
                  {isFull ? <Badge tone="expense">Penuh</Badge> : null}
                  <span
                    className={cn(
                      "font-medium",
                      isFull ? "text-fcc-expense" : "text-muted-foreground",
                    )}
                  >
                    {session.filled}/{session.capacity}
                  </span>
                </span>
              </div>
              <ProgressBar
                className="mt-2"
                value={session.filled}
                max={session.capacity}
                tone={session.classKey === "boxing" ? "boxing" : "muaythai"}
              />
            </div>
          );
        })}
      </div>
    </DashboardCard>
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
        <DetailTag color="var(--fcc-ending)">{total} menunggu</DetailTag>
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
              <Badge tone="neutral">{item.count}</Badge>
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
        subtitle={`Total ${formatRupiahCompact(total)} · November 2026`}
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
                <span className="shrink-0 font-medium">
                  {formatRupiahCompact(source.amount)}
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

function ExpiringMembersCard() {
  return (
    <DashboardCard>
      <DetailHeader
        title="Segera berakhir"
        subtitle="14 hari ke depan · 14 member"
      >
        <DetailTag color="var(--fcc-ending)">14 member</DetailTag>
      </DetailHeader>

      <div className="mt-4 space-y-2">
        {expiringMembers.map((member) => {
          const style = classStyles[member.classKey];

          return (
            <div
              key={member.id}
              className="flex items-center gap-3 rounded-lg border border-border bg-foreground/5 p-3"
            >
              <AvatarInitials
                initials={member.initials}
                classKey={member.classKey}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium">{member.name}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                  <ChartMarker color={style.color} />
                  {style.label} · berakhir {member.endDate}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                title="Tersedia di Fase 4"
                className="h-7 shrink-0 px-2.5 text-[10px]"
              >
                Perpanjang
              </Button>
            </div>
          );
        })}
      </div>

      <Button
        type="button"
        variant="ghost"
        size="sm"
        title="Tersedia di Fase 4"
        className="mt-4 h-auto gap-1 px-0 text-xs font-medium text-primary hover:bg-transparent"
      >
        Lihat semua 14 member
        <ArrowUpRight className="size-3" />
      </Button>
    </DashboardCard>
  );
}
