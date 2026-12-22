"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from "recharts";
import { DashboardChartTooltip } from "@/components/watermelon/capitalio-dashboard/components/capitalio/shared";
import type { AttendancePoint, MoneyPoint } from "@/lib/dashboard-types";
import { formatNumber, formatRupiahCompact } from "@/lib/format";

const boxingColor = "var(--fcc-boxing)";
const muayThaiColor = "var(--fcc-muaythai)";
const incomeColor = "var(--fcc-income)";
const expenseColor = "var(--fcc-expense)";
const netColor = "var(--fcc-muaythai)";
const visitColor = "var(--fcc-visit-general)";

const axisTick = {
  fill: "var(--muted-foreground)",
  fontSize: "0.75rem",
} as const;

function formatRupiahAxis(value: number) {
  if (value >= 1_000_000_000) {
    return `${(value / 1_000_000_000).toLocaleString("id-ID", {
      maximumFractionDigits: 1,
    })} M`;
  }

  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toLocaleString("id-ID", {
      maximumFractionDigits: 0,
    })} jt`;
  }

  return formatNumber(value);
}

// Capitalio-style chart for Net Worth (used for Uang Keluar)
function createLineChartData(points: readonly { label: string; value: number }[], baseline: number) {
  const values = points.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const floor = 8;
  const ceiling = baseline - 8;

  return points.map((point, index) => ({
    name: point.label,
    x: index * 48,
    value: floor + ((point.value - min) / span) * (ceiling - floor),
  }));
}

function getAxisLabels(points: readonly { label: string }[]) {
  const visible = points.length <= 3 ? points : points.filter((_, index) => index % 2 === 0);
  return visible.map((point) => point.label);
}

function AxisLabels({ labels }: { labels: readonly string[] }) {
  return (
    <div className="flex items-center justify-between text-xs leading-none text-muted-foreground">
      {labels.map((label) => (
        <span key={label}>{label}</span>
      ))}
    </div>
  );
}

export function KpiLineChart({ data, color, baseline = 58 }: { data: readonly { label: string; value: number }[]; color: string; baseline?: number }) {
  const chartData = createLineChartData(data, baseline);
  const xDomain = [chartData[0]?.x ?? 0, chartData[chartData.length - 1]?.x ?? 0];
  const axisLabels = getAxisLabels(data);

  return (
    <div className="space-y-2">
      <div className="h-16 w-full" role="img" style={{ color }} aria-label="Trend grafik">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={`kpi-line-fill`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.32" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <XAxis dataKey="x" type="number" hide domain={xDomain} />
            <YAxis hide domain={[0, baseline]} />
            <RechartsTooltip cursor={false} content={<DashboardChartTooltip colors={{ value: color }} names={{ value: "Trend" }} />} />
            <Area dataKey="value" dot={false} fill="url(#kpi-line-fill)" isAnimationActive stroke="currentColor" strokeWidth={2} type="monotone" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <AxisLabels labels={axisLabels} />
    </div>
  );
}

// Capitalio-style chart for Risk Score (used for Absensi)
export function KpiAreaChart({ data, color, baseline = 48 }: { data: readonly { label: string; value: number }[]; color: string; baseline?: number }) {
  const chartData = createLineChartData(data, baseline);
  const xDomain = [chartData[0]?.x ?? 0, chartData[chartData.length - 1]?.x ?? 0];
  const axisLabels = getAxisLabels(data);

  return (
    <div className="space-y-2">
      <div className="h-12 w-full" role="img" style={{ color }} aria-label="History grafik">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
            <defs>
              <linearGradient id={`kpi-area-fill`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.36" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <XAxis dataKey="x" type="number" hide domain={xDomain} />
            <YAxis hide domain={[0, baseline]} />
            <RechartsTooltip cursor={false} content={<DashboardChartTooltip colors={{ value: color }} names={{ value: "History" }} />} />
            <Area dataKey="value" dot={false} fill="url(#kpi-area-fill)" isAnimationActive stroke="currentColor" strokeWidth={2} type="monotone" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <AxisLabels labels={axisLabels} />
    </div>
  );
}

// Capitalio-style chart for Portfolio Return (used for Member Aktif)
interface BarShapeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  payload?: {
    isActive?: boolean;
  };
}

export function KpiBarsChart({
  data,
  color,
  maxValue = 32,
  targetProgress,
  targetGained,
  targetGoal,
}: {
  data: readonly { label: string; value: number }[];
  color: string;
  maxValue?: number;
  targetProgress?: number;
  targetGained?: string;
  targetGoal?: string;
}) {
  const chartData = data.map((bar, index) => ({
    name: bar.label,
    value: bar.value,
    isActive: index === data.length - 1,
  }));
  const axisLabels = getAxisLabels(data);

  return (
    <div className="space-y-3">
      {targetProgress !== undefined && (
        <div className="space-y-2">
          <div
            className="h-2 overflow-hidden rounded-sm"
            style={{
              backgroundColor: "color-mix(in oklab, var(--foreground) 7%, transparent)",
            }}>
            <div className="dashboard-progress-fill h-full rounded-sm" style={{ backgroundColor: color, width: `${targetProgress}%` }} />
          </div>
          <div className="flex items-center justify-between text-xs leading-none">
            <span className="font-medium text-foreground">{targetGained}</span>
            <span className="text-muted-foreground">{targetGoal}</span>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <div role="img" aria-label="Bars chart" className="h-8 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 0, right: 0, bottom: 0, left: 0 }}>
              <XAxis dataKey="name" hide />
              <YAxis hide domain={[0, maxValue]} />
              <RechartsTooltip cursor={false} content={<DashboardChartTooltip colors={{ value: color }} names={{ value: "Return" }} />} />
              <Bar
                activeBar={(props: BarShapeProps) => (
                  <rect x={props.x ?? 0} y={props.y ?? 0} width={props.width ?? 0} height={props.height ?? 0} rx="0.25rem" fill={props.payload?.isActive ? color : `color-mix(in oklab, ${color} 65%, transparent)`} />
                )}
                dataKey="value"
                fill={color}
                isAnimationActive
                shape={(props: BarShapeProps) => (
                  <rect x={props.x ?? 0} y={props.y ?? 0} width={props.width ?? 0} height={props.height ?? 0} rx="0.25rem" fill={props.payload?.isActive ? color : `color-mix(in oklab, ${color} 35%, transparent)`} />
                )}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <AxisLabels labels={axisLabels} />
      </div>
    </div>
  );
}

export function AttendanceBarChart({ data }: { data: AttendancePoint[] }) {
  const chartData = data.map((point) => ({
    ...point,
    visit: point.boxingVisit + point.muayThaiVisit,
  }));

  return (
    <div className="h-64 w-full" role="img" aria-label="Grafik absensi member dan visit Boxing dan Muay Thai">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={chartData} barCategoryGap="18%" barGap={4} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5" />
          <XAxis axisLine={false} dataKey="label" dy={8} tick={axisTick} tickLine={false} />
          <YAxis axisLine={false} tick={axisTick} tickLine={false} width={42} />
          <RechartsTooltip
            cursor={{ fill: "var(--muted)", fillOpacity: 0.5 }}
            content={
              <DashboardChartTooltip
                colors={{
                  boxing: boxingColor,
                  muayThai: muayThaiColor,
                  visit: visitColor,
                }}
                names={{
                  boxing: "Boxing",
                  muayThai: "Muay Thai",
                  visit: "Visit",
                }}
                valueFormatter={(value) => formatNumber(Number(value))}
              />
            }
          />
          <Bar dataKey="boxing" fill={boxingColor} isAnimationActive={false} maxBarSize={28} radius={[4, 4, 0, 0]} />
          <Bar dataKey="muayThai" fill={muayThaiColor} isAnimationActive={false} maxBarSize={28} radius={[4, 4, 0, 0]} />
          <Bar dataKey="visit" fill={visitColor} isAnimationActive={false} maxBarSize={28} radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MoneyLineChart({
  data,
  showNet = false,
}: {
  data: MoneyPoint[];
  showNet?: boolean;
}) {
  const chartData = showNet
    ? data.map((point) => ({
        ...point,
        net: point.income - point.expense,
      }))
    : data;

  return (
    <div className="w-full">
      <div
        className="dashboard-dot-grid h-72 w-full overflow-hidden rounded-md"
        role="img"
        aria-label={
          showNet
            ? "Grafik uang masuk, uang keluar, dan keuntungan bersih"
            : "Grafik uang masuk dan uang keluar"
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 16, right: 8, bottom: 0, left: 0 }}
          >
            <defs>
              <linearGradient id="fcc-income-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={incomeColor} stopOpacity="0.32" />
                <stop offset="100%" stopColor={incomeColor} stopOpacity="0" />
              </linearGradient>
            </defs>
            <XAxis
              axisLine={false}
              dataKey="label"
              tick={false}
              tickLine={false}
            />
            <YAxis
              axisLine={false}
              domain={[(min: number) => Math.min(0, min), "auto"]}
              tick={axisTick}
              tickFormatter={formatRupiahAxis}
              tickLine={false}
              width={48}
            />
            <RechartsTooltip
              cursor={false}
              content={
                <DashboardChartTooltip
                  colors={{
                    income: incomeColor,
                    expense: expenseColor,
                    net: netColor,
                  }}
                  names={{
                    income: "Uang masuk",
                    expense: "Uang keluar",
                    net: "Keuntungan bersih",
                  }}
                  valueFormatter={(value) => formatRupiahCompact(Number(value))}
                />
              }
            />
            <Area activeDot={{ r: 4, strokeWidth: 0, fill: incomeColor }} dataKey="income" dot={false} fill="url(#fcc-income-fill)" isAnimationActive={false} stroke={incomeColor} strokeWidth={3} type="monotone" />
            <Area activeDot={{ r: 4, strokeWidth: 0, fill: expenseColor }} dataKey="expense" dot={false} fill="transparent" isAnimationActive={false} stroke={expenseColor} strokeWidth={3} type="monotone" />
            {showNet ? (
              <Area
                activeDot={{ r: 4, strokeWidth: 0, fill: netColor }}
                dataKey="net"
                dot={false}
                fill="transparent"
                isAnimationActive={false}
                stroke={netColor}
                strokeWidth={3}
                type="monotone"
              />
            ) : null}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div
        className="mt-3 grid min-w-0 pl-12 text-center text-xs text-muted-foreground"
        style={{
          gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))`,
        }}
      >
        {data.map((point) => (
          <span key={point.label} className="truncate">
            {point.label}
          </span>
        ))}
      </div>
    </div>
  );
}

