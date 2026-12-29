'use client'

import {
  BlockReady,
  BlockStateProvider,
  type BlockStateProps,
  getBlockState,
} from '@/components/dashboardblocks/block-state'
import {
  ChartTooltipFrame,
  ChartTooltipItem,
  chartAxisProps,
  chartBarCursor,
  chartGridProps,
  chartValueAxisWidth,
} from '@/components/dashboardblocks/chart'
import { ChartPanelTable } from '@/components/dashboardblocks/chart-panel'
import {
  DISTRIBUTION_THRESHOLD_COLOR,
  type DistributionBin,
  DistributionKey,
  Histogram,
  formatDistributionShare,
  getShareAbove,
  quantileFromBins,
} from '@/components/dashboardblocks/distribution'
import { KPIValue } from '@/components/dashboardblocks/kpi'
import { formatNumber, formatPercent } from '@/lib/dashboardblocks/format'
import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Text,
  Tooltip,
  XAxis,
  YAxis,
  type XAxisTickContentProps,
} from 'recharts'

import { Card, CardContent } from '@/components/ui/card'

interface DistributionSeries {
  color: string
  key: string
  label: string
  values: number[]
}

interface Distribution1Props extends BlockStateProps {
  action?: ReactNode
  /** Leave out, or pass none, to show the empty state. */
  bins?: DistributionBin[]
  className?: string
  color?: string
  description: string
  formatter?: (value: number) => string
  /** Period labels for the stacked category chart. */
  labels?: string[]
  limit?: { label: string; value: number }
  /** Called with the category index when a bar or x-axis label is selected. */
  onPointClick?: (index: number) => void
  selectedPointIndex?: number
  /** Optional category series. When provided, the chart renders stacked bars per period. */
  series?: DistributionSeries[]
  title: string
  /** @default 'requests' */
  unit?: string
}

function DistributionClickableTick({
  index = 0,
  payload,
  selected,
  onSelect,
  x,
  y,
  textAnchor,
  verticalAnchor,
  angle,
  className,
}: XAxisTickContentProps & {
  selected?: boolean
  onSelect: (index: number) => void
}) {
  const label = String(payload.value)
  const compactLabel = label.trim().split(/\s+/).pop() ?? label
  const select = () => onSelect(index)
  const numX = Number(x)
  const numY = Number(y)
  const textProps = {
    x,
    y,
    textAnchor,
    verticalAnchor,
    angle,
    ...chartAxisProps.tick,
    fill: selected ? 'var(--color-foreground)' : 'var(--color-muted-foreground)',
    fontWeight: selected ? 600 : 400,
  }
  return (
    <g
      role='button'
      tabIndex={0}
      aria-label={`Lihat absensi ${label}`}
      className='cursor-pointer outline-none focus-visible:opacity-70'
      onClick={select}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          select()
        }
      }}
    >
      {Number.isFinite(numX) && Number.isFinite(numY) ? (
        <rect x={numX - 16} y={numY - 4} width={32} height={24} fill='transparent' />
      ) : null}
      <Text {...textProps} className={`${className ?? ''} hidden sm:block`}>
        {label}
      </Text>
      <Text {...textProps} className={`${className ?? ''} sm:hidden`}>
        {compactLabel}
      </Text>
    </g>
  )
}

const EDGES = [0, 25, 50, 75, 100, 150, 200, 300, 400, 600, 800, 1_200, 1_600, 2_400]
const COUNTS = [
  1_820, 6_940, 11_260, 12_480, 18_950, 12_310, 11_870, 5_240, 3_120, 1_140, 620, 290,
  105,
]

const exampleProps: Distribution1Props = {
  bins: COUNTS.map((count, index) => ({ count, x0: EDGES[index], x1: EDGES[index + 1] })),
  description: 'Last 24 hours. Buckets widen as times grow.',
  formatter: (value) =>
    value >= 1_000
      ? `${formatNumber(value / 1_000)} s`
      : `${formatNumber(value, { maximumFractionDigits: 0 })} ms`,
  limit: { label: 'SLO', value: 800 },
  title: 'Response time distribution',
  unit: 'requests',
}

const Distribution1 = (props: Distribution1Props) => {
  const {
    action,
    bins = [],
    className,
    color,
    description,
    formatter = (value) => formatNumber(value, { maximumFractionDigits: 0 }),
    labels = [],
    limit,
    onPointClick,
    selectedPointIndex,
    series = [],
    errorMessage,
    status,
    title,
    unit = 'requests',
  } = props
  const seriesMode = series.length > 0 && labels.length > 0
  const chartData = seriesMode
    ? labels.map((label, index) => {
        const row: Record<string, string | number> = { label }
        for (const item of series) row[item.key] = item.values[index] ?? 0
        return row
      })
    : []
  const seriesTotals = series.map((item) => ({
    ...item,
    total: item.values.reduce((sum, value) => sum + value, 0),
  }))
  const state = getBlockState(status, seriesMode ? chartData : bins)
  const blank = state === 'empty' || state === 'error'

  const total = bins.reduce((sum, bin) => sum + bin.count, 0)
  const percentiles = [
    { label: 'p50', value: quantileFromBins(bins, 0.5) },
    { label: 'p95', value: quantileFromBins(bins, 0.95) },
    { label: 'p99', value: quantileFromBins(bins, 0.99) },
  ]
  const over = limit ? getShareAbove(bins, limit.value) : 0
  const range = (bin: DistributionBin) => `${formatter(bin.x0)}–${formatter(bin.x1)}`
  const seriesRows = chartData.map((row) => {
    const out: Record<string, string> = { label: String(row.label) }
    for (const item of series) {
      out[item.key] = formatNumber(Number(row[item.key] ?? 0), { maximumFractionDigits: 0 })
    }
    out.total = formatNumber(
      series.reduce((sum, item) => sum + Number(row[item.key] ?? 0), 0),
      { maximumFractionDigits: 0 },
    )
    return out
  })

  return (
    <BlockStateProvider errorMessage={errorMessage} state={state}>
      <Card
        className={cn(
          'min-w-0 rounded-[var(--radius)] border-0 bg-card shadow-fcc ring-0',
          className,
        )}
      >
        <CardContent>
          <section className='@container flex flex-col gap-4'>
            <header className='flex flex-wrap items-start justify-between gap-3'>
              <div className='min-w-0 space-y-1'>
                <h3 className='text-xl font-medium'>{title}</h3>
                <p className='text-muted-foreground text-sm'>{description}</p>
              </div>
              {action ? <div className='shrink-0'>{action}</div> : null}
            </header>
            {seriesMode ? (
              <dl
                className='grid gap-x-6 gap-y-4 border-t pt-4'
                style={{ gridTemplateColumns: `repeat(${seriesTotals.length}, minmax(0, 1fr))` }}
              >
                {seriesTotals.map((item) => (
                  <div key={item.key} className='flex flex-col gap-1'>
                    <dt className='text-muted-foreground flex items-center gap-1.5 text-sm'>
                      <DistributionKey color={item.color} shape='bar' />
                      {item.label}
                    </dt>
                    <dd>
                      <KPIValue value={item.total} format={formatter} />
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <dl
                className={cn(
                  'grid grid-cols-3 gap-x-6 gap-y-4 border-t pt-4',
                  limit && '@md:grid-cols-4',
                )}
              >
                {limit && (
                  <div className='col-span-3 flex flex-col gap-1 @md:col-span-1'>
                    <dt className='text-muted-foreground text-sm'>
                      Melebihi {limit.label}
                    </dt>
                    <dd>
                      <KPIValue
                        value={over}
                        format={(value) =>
                          formatPercent(value, { minimumFractionDigits: 1 })
                        }
                      />
                    </dd>
                    <BlockReady className='text-xs'>
                      <dd className='text-muted-foreground text-xs'>
                        dari {formatNumber(total)} {unit} melebihi {formatter(limit.value)}
                      </dd>
                    </BlockReady>
                  </div>
                )}
                {percentiles.map(
                  (percentile, index) =>
                    (!blank || (!limit && index === 0)) && (
                      <div key={percentile.label} className='flex flex-col gap-1'>
                        <dt className='text-muted-foreground text-sm'>
                          {percentile.label}
                        </dt>
                        <dd>
                          <KPIValue
                            className={limit || index > 0 ? 'text-2xl' : undefined}
                            value={percentile.value}
                            format={formatter}
                          />
                        </dd>
                      </div>
                    ),
                )}
              </dl>
            )}
            {!blank && (
              <ul className='text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs'>
                {seriesMode ? (
                  seriesTotals.map((item) => (
                    <li key={item.key} className='flex items-center gap-1.5'>
                      <DistributionKey color={item.color} shape='bar' />
                      {item.label}
                    </li>
                  ))
                ) : (
                  <>
                    <li className='flex items-center gap-1.5'>
                      <DistributionKey color={color} shape='bar' />
                      {unit.charAt(0).toUpperCase()}
                      {unit.slice(1)}
                    </li>
                    {limit && (
                      <li className='flex items-center gap-1.5'>
                        <DistributionKey color={DISTRIBUTION_THRESHOLD_COLOR} shape='bar' />
                        Melebihi {limit.label}
                      </li>
                    )}
                    <li className='flex items-center gap-1.5'>
                      <DistributionKey shape='median' />
                      Persentil
                    </li>
                  </>
                )}
              </ul>
            )}
            {seriesMode ? (
              <div
                role='img'
                aria-label={
                  onPointClick
                    ? `Grafik ${title}. Pilih tanggal untuk melihat absensi hari itu.`
                    : `Grafik ${title}`
                }
                className='h-64 w-full'
              >
                <ResponsiveContainer width='100%' height='100%'>
                  <BarChart
                    accessibilityLayer={false}
                    barCategoryGap='28%'
                    data={chartData}
                    margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
                  >
                    <CartesianGrid {...chartGridProps} />
                    <XAxis
                      {...chartAxisProps}
                      dataKey='label'
                      interval={onPointClick ? 0 : 'preserveStartEnd'}
                      tickMargin={8}
                      tick={
                        onPointClick
                          ? (tickProps) => (
                              <DistributionClickableTick
                                {...tickProps}
                                selected={tickProps.index === selectedPointIndex}
                                onSelect={onPointClick}
                              />
                            )
                          : chartAxisProps.tick
                      }
                    />
                    <YAxis
                      {...chartAxisProps}
                      allowDecimals={false}
                      tickFormatter={(value: number) =>
                        formatNumber(value, { maximumFractionDigits: 0 })
                      }
                      width={chartValueAxisWidth}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        const row = payload?.[0]?.payload as
                          | Record<string, string | number>
                          | undefined
                        if (!active || !row) return null
                        const rowTotal = series.reduce(
                          (sum, item) => sum + Number(row[item.key] ?? 0),
                          0,
                        )
                        return (
                          <ChartTooltipFrame>
                            <span className='font-medium tabular-nums'>
                              {String(row.label)}
                            </span>
                            {series.map((item) => (
                              <ChartTooltipItem
                                key={item.key}
                                color={item.color}
                                name={item.label}
                                value={formatNumber(Number(row[item.key] ?? 0), {
                                  maximumFractionDigits: 0,
                                })}
                              />
                            ))}
                            <ChartTooltipItem
                              name='Total'
                              value={formatNumber(rowTotal, { maximumFractionDigits: 0 })}
                            />
                          </ChartTooltipFrame>
                        )
                      }}
                      cursor={chartBarCursor}
                    />
                    {series.map((item) => (
                      <Bar
                        key={item.key}
                        dataKey={item.key}
                        fill={item.color}
                        name={item.label}
                        radius={[4, 4, 0, 0]}
                        className={onPointClick ? 'cursor-pointer' : undefined}
                        onClick={
                          onPointClick
                            ? (_data, index) => onPointClick(index)
                            : undefined
                        }
                      />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <Histogram
                aria-label={`Grafik ${title}`}
                bins={bins}
                className='h-64'
                color={color}
                formatEdge={formatter}
                markers={percentiles}
                threshold={
                  limit
                    ? {
                        label: `${limit.label} ${formatter(limit.value)}`,
                        value: limit.value,
                      }
                    : undefined
                }
                tickEvery={2}
                unit={unit}
              />
            )}
            {seriesMode ? (
              <ChartPanelTable
                caption={`Total absensi per periode: ${description}`}
                columns={[
                  { key: 'label', label: 'Periode' },
                  ...series.map((item) => ({ key: item.key, label: item.label })),
                  { key: 'total', label: 'Total' },
                ]}
                rows={seriesRows}
              />
            ) : (
              <ChartPanelTable
                caption={`${title}: ${description} p50 ${formatter(percentiles[0].value)}, p95 ${formatter(percentiles[1].value)}, p99 ${formatter(percentiles[2].value)}.`}
                columns={[
                  { key: 'label', label: 'Rentang' },
                  { key: 'count', label: unit.charAt(0).toUpperCase() + unit.slice(1) },
                  { key: 'share', label: 'Porsi' },
                ]}
                rows={bins.map((bin) => ({
                  count: formatNumber(bin.count),
                  label: range(bin),
                  share: formatDistributionShare(bin.count / (total || 1)),
                }))}
              />
            )}
          </section>
        </CardContent>
      </Card>
    </BlockStateProvider>
  )
}

export {
  Distribution1,
  exampleProps as distribution1ExampleProps,
  type Distribution1Props,
  type DistributionSeries,
}
