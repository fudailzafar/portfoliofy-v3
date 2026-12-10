'use client';

import { useEffect, useMemo, useState } from 'react';
import { CaretLeftIcon } from '@phosphor-icons/react/ssr';
import { niceCountTicks } from '@/lib/chartTicks';
import type { TopPageRow } from '@/lib/topPages';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type PageViewRange = 'week' | 'month' | 'year' | 'all';

const RANGE_LABELS: Record<PageViewRange, string> = {
  week: 'Last week',
  month: 'Last month',
  year: 'Last year',
  all: 'All time',
};

interface InsightsData {
  total: number;
  series: { date: string; views: number }[];
  topPages: TopPageRow[];
  hasCustomDomain: boolean;
  customDomain: string | null;
}

// Gridlines: three equal columns plus a half column (3.5 units), as
// fractions of plot width. 0 is the plot edge, not a drawn line.
const GRID_COLUMN_START_FRACTIONS = [0, 2 / 7, 4 / 7, 6 / 7];

const verticalGridGenerator = ({
  offset,
}: {
  offset: { left: number; width: number };
}) => {
  const { left, width } = offset;
  return [0, ...GRID_COLUMN_START_FRACTIONS.slice(1), 1].map(
    (f) => left + f * width,
  );
};

// X-axis ticks sit on the gridlines, not on the last data point.
const gridColumnTickIndices = (length: number) => {
  if (length <= 1) return [0];
  return Array.from(
    new Set(
      GRID_COLUMN_START_FRACTIONS.map((f) => Math.round(f * (length - 1))),
    ),
  );
};

const TOP_PAGES_SHOWN = 5;

const formatAxisDate = (value: string) => {
  // Parse "YYYY-MM-DD" by hand; new Date() can shift the day by timezone.
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    day: 'numeric',
  });
};

export function InsightsTab() {
  const [range, setRange] = useState<PageViewRange>('week');
  const [domain, setDomain] = useState<'portfoliofy' | 'custom'>('portfoliofy');
  const [view, setView] = useState<'overview' | 'all'>('overview');
  const [data, setData] = useState<InsightsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const yAxis = useMemo(
    () =>
      niceCountTicks(Math.max(0, ...(data?.series ?? []).map((p) => p.views))),
    [data],
  );

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    fetch(`/api/insights?range=${range}&domain=${domain}`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch(() => {
        if (!cancelled) setData(null);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [range, domain]);

  return (
    <div className="mx-auto flex max-w-2xl flex-col">
      <div className="mb-8 flex items-center justify-between border-b border-border-subtle pb-4">
        <h2 className="text-xl font-bold text-content-primary sm:text-2xl">
          Insights
        </h2>
      </div>

      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-6">
          {view === 'all' && (
            <button
              onClick={() => setView('overview')}
              aria-label="Back"
              className="-ml-1.5 flex h-8 w-8 items-center justify-center rounded-md text-content-secondary active:bg-surface-2"
            >
              <CaretLeftIcon className="h-5 w-5" />
            </button>
          )}
          {/* Only worth choosing between profiles once a custom domain exists. */}
          {data?.hasCustomDomain && (
            <Select
              value={domain}
              onValueChange={(value) =>
                setDomain(value as 'portfoliofy' | 'custom')
              }
            >
              <SelectTrigger className="h-10 w-auto gap-3 border border-border-strong bg-surface-card font-medium text-content-primary shadow-sm dark:border-none dark:bg-border-subtle">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="portfoliofy">Portfoliofy profile</SelectItem>
                <SelectItem value="custom">{data.customDomain}</SelectItem>
              </SelectContent>
            </Select>
          )}

          <Select
            value={range}
            onValueChange={(value) => setRange(value as PageViewRange)}
          >
            <SelectTrigger className="ml-auto h-10 w-auto gap-3 border border-border-strong bg-surface-card font-medium text-content-primary shadow-sm dark:border-none dark:bg-border-subtle">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(RANGE_LABELS) as PageViewRange[]).map((key) => (
                <SelectItem key={key} value={key}>
                  {RANGE_LABELS[key]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <h3 className="text-[18px] font-medium tabular-nums text-content-primary">
          {isLoading ? '—' : (data?.total ?? 0)} page views
        </h3>

        {view === 'overview' && (
          <>
            <div className="h-[300px] w-full overflow-hidden rounded-2xl border border-border-subtle bg-surface-card p-4">
              {data?.series?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart
                    data={data.series}
                    margin={{ top: 10, right: 12, left: 0, bottom: 8 }}
                  >
                    <defs>
                      <linearGradient
                        id="pageViewsFill"
                        x1="0"
                        y1="0"
                        x2="0"
                        y2="1"
                      >
                        <stop
                          offset="0%"
                          stopColor="#0A78EB"
                          stopOpacity={0.25}
                        />
                        <stop
                          offset="100%"
                          stopColor="#0A78EB"
                          stopOpacity={0}
                        />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      stroke="currentColor"
                      className="text-border-subtle"
                      verticalCoordinatesGenerator={verticalGridGenerator}
                    />
                    <XAxis
                      dataKey="date"
                      ticks={gridColumnTickIndices(data.series.length).map(
                        (i) => data.series[i].date,
                      )}
                      tickFormatter={formatAxisDate}
                      tickLine={{ stroke: 'var(--border-subtle)' }}
                      tickSize={12}
                      axisLine={false}
                      tickMargin={16}
                      className="fill-content-muted"
                      style={{ fontSize: 14 }}
                    />
                    <YAxis
                      domain={[0, yAxis.top]}
                      ticks={yAxis.ticks}
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      width={36}
                      className="fill-content-muted"
                      style={{ fontSize: 14 }}
                    />
                    <Tooltip
                      formatter={(value) => [String(value ?? 0), 'Views']}
                      labelFormatter={(label) =>
                        typeof label === 'string'
                          ? formatAxisDate(label)
                          : label
                      }
                      contentStyle={{
                        borderRadius: 8,
                        border: '1px solid var(--border-subtle)',
                        background: 'var(--surface-1)',
                        color: 'var(--content-primary)',
                        fontSize: 13,
                      }}
                    />
                    <Area
                      type="linear"
                      dataKey="views"
                      stroke="#0A78EB"
                      strokeWidth={2}
                      strokeLinejoin="round"
                      strokeLinecap="round"
                      fill="url(#pageViewsFill)"
                      isAnimationActive
                      animationDuration={900}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-[13px] text-content-muted">
                  {isLoading ? 'Loading…' : 'No views yet'}
                </div>
              )}
            </div>

            <div className="flex items-baseline justify-between">
              <h3 className="text-[18px] font-medium text-content-primary">
                Top pages
              </h3>
              {(data?.topPages?.length ?? 0) > TOP_PAGES_SHOWN && (
                <button
                  onClick={() => setView('all')}
                  className="text-[14px] text-content-muted"
                >
                  See all
                </button>
              )}
            </div>
            <TopPagesList
              rows={data?.topPages?.slice(0, TOP_PAGES_SHOWN)}
              isLoading={isLoading}
            />
          </>
        )}

        {view === 'all' && (
          <TopPagesList rows={data?.topPages} isLoading={isLoading} showViews />
        )}
      </div>
    </div>
  );
}

function TopPagesList({
  rows,
  isLoading,
  showViews = false,
}: {
  rows: TopPageRow[] | undefined;
  isLoading: boolean;
  showViews?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border-subtle bg-surface-card">
      {rows?.length ? (
        <ul className="divide-y divide-border-subtle">
          {rows.map((row) => (
            <li
              key={row.slug ?? 'profile'}
              className="flex items-center justify-between gap-4 px-4 py-3 text-[15px] text-content-primary"
            >
              <span className="min-w-0 truncate">{row.label}</span>
              <span className="shrink-0 tabular-nums text-content-muted">
                {showViews &&
                  `${row.views} ${row.views === 1 ? 'view' : 'views'} · `}
                {row.percent}%
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex h-24 items-center justify-center text-[13px] text-content-muted">
          {isLoading ? 'Loading…' : 'No views yet'}
        </div>
      )}
    </div>
  );
}
