import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, ArrowDown, ArrowRight, ArrowUpRight, BookOpen, BriefcaseBusiness,
  CalendarDays, CheckCircle2, Clock3, FileText, Inbox, Layers3, RefreshCw,
  ShieldCheck, Users,
} from 'lucide-react';
import { Button } from '../components/ui/button.jsx';
import Skeleton from '../components/ui/skeleton.jsx';
import * as api from '../lib/api.js';

const SERIES = [
  { key: 'enrollments', label: 'Enrolments', color: '#f87171' },
  { key: 'leads', label: 'Leads', color: '#38bdf8' },
  { key: 'users', label: 'Accounts', color: '#34d399' },
];

const STAGES = [
  { key: 'new', label: 'New', color: '#f87171' },
  { key: 'contacted', label: 'Contacted', color: '#fbbf24' },
  { key: 'qualified', label: 'Qualified', color: '#34d399' },
  { key: 'closed', label: 'Closed', color: '#94a3b8' },
];

const countFormat = new Intl.NumberFormat('en-US');
const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', year: 'numeric',
});

function formatMonth(month) {
  const date = new Date(`${month}-01T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? month : monthFormat.format(date);
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Date unavailable' : dateFormat.format(date);
}

function PeriodChange({ period }) {
  const current = period?.last30Days || 0;
  const previous = period?.previous30Days || 0;
  if (!previous) {
    return (
      <span className="text-zinc-500">
        {current ? 'New activity in the last 30 days' : 'No activity in the last 60 days'}
      </span>
    );
  }
  const change = Math.round(((current - previous) / previous) * 100);
  if (change === 0) return <span className="text-zinc-500">No change vs previous 30 days</span>;
  const positive = change > 0;
  const Icon = positive ? ArrowUpRight : ArrowDown;
  return (
    <span className={positive ? 'inline-flex items-center gap-1 text-emerald-300' : 'inline-flex items-center gap-1 text-zinc-400'}>
      <Icon className="size-3.5" />
      {Math.abs(change)}% vs previous 30 days
    </span>
  );
}

function MetricCard({ label, value, detail, period, icon: Icon, tone }) {
  return (
    <article className="group relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#0b1016] p-5 transition-colors hover:border-white/[0.14]">
      <div className={`absolute inset-x-0 top-0 h-px ${tone}`} />
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-500">{label}</p>
          <p className="mt-4 font-display text-4xl font-semibold tracking-tight text-white tabular-nums">
            {countFormat.format(value || 0)}
          </p>
        </div>
        <span className="grid size-10 place-items-center rounded-lg border border-white/[0.07] bg-white/[0.03] text-zinc-300">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <div className="mt-4 flex min-h-5 flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px]">
        {period ? (
          <>
            <span className="font-medium text-zinc-300">{countFormat.format(period.last30Days || 0)} last 30d</span>
            <PeriodChange period={period} />
          </>
        ) : <span className="text-zinc-500">{detail}</span>}
      </div>
    </article>
  );
}

function ChartPanel({ activity, range, onRangeChange }) {
  const [visible, setVisible] = useState(() => new Set(SERIES.map(({ key }) => key)));
  const points = activity.slice(-range);
  const plotted = SERIES.filter(({ key }) => visible.has(key));
  const maxValue = Math.max(1, ...points.flatMap((point) => plotted.map(({ key }) => point[key] || 0)));
  const chart = { width: 760, height: 280, left: 44, right: 14, top: 18, bottom: 38 };
  const innerWidth = chart.width - chart.left - chart.right;
  const innerHeight = chart.height - chart.top - chart.bottom;
  const x = (index) => chart.left + (points.length <= 1 ? innerWidth / 2 : (index / (points.length - 1)) * innerWidth);
  const y = (value) => chart.top + innerHeight - ((value || 0) / maxValue) * innerHeight;
  const hasActivity = points.some((point) => plotted.some(({ key }) => point[key] > 0));
  const ticks = [...new Set([0, Math.ceil(maxValue / 2), maxValue])];

  const toggleSeries = (key) => {
    setVisible((current) => {
      const next = new Set(current);
      if (next.has(key) && next.size > 1) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <section className="min-w-0 rounded-xl border border-white/[0.08] bg-[#0b1016]">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/[0.06] px-5 py-5 sm:px-6">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="size-4 text-sky-300" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-white">Activity over time</h2>
          </div>
          <p className="mt-1 text-xs text-zinc-500">Monthly enrolments, enquiries and account creation</p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-white/[0.08] bg-black/20 p-1" aria-label="Chart range">
          {[6, 12].map((months) => (
            <button
              key={months}
              type="button"
              onClick={() => onRangeChange(months)}
              aria-pressed={range === months}
              className={`rounded-md px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                range === months ? 'bg-white/[0.1] text-white' : 'text-zinc-500 hover:text-zinc-200'
              }`}
            >
              {months}M
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 px-5 pt-4 sm:px-6" aria-label="Toggle chart series">
        {SERIES.map((series) => (
          <button
            type="button"
            key={series.key}
            aria-pressed={visible.has(series.key)}
            onClick={() => toggleSeries(series.key)}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] transition-colors ${
              visible.has(series.key) ? 'border-white/[0.12] bg-white/[0.04] text-zinc-200' : 'border-transparent text-zinc-600'
            }`}
          >
            <span className="size-1.5 rounded-full" style={{ backgroundColor: series.color }} />
            {series.label}
          </button>
        ))}
      </div>

      {hasActivity ? (
        <div className="min-w-0 overflow-x-auto px-3 pb-4 pt-3 sm:px-5">
          <svg
            className="h-auto min-w-[600px] w-full overflow-visible"
            viewBox={`0 0 ${chart.width} ${chart.height}`}
            role="img"
            aria-label={`Monthly activity for the last ${range} months`}
          >
            <title>Monthly activity by record type</title>
            {ticks.map((tick, index) => {
              const tickY = y(tick);
              return (
                <g key={`${tick}-${index}`}>
                  <line x1={chart.left} y1={tickY} x2={chart.width - chart.right} y2={tickY} stroke="#ffffff" strokeOpacity="0.07" />
                  <text x={chart.left - 10} y={tickY + 4} textAnchor="end" fill="#71717a" fontSize="10" fontFamily="monospace">
                    {countFormat.format(tick)}
                  </text>
                </g>
              );
            })}
            {plotted.map((series) => {
              const path = points.map((point, index) => `${index ? 'L' : 'M'} ${x(index)} ${y(point[series.key])}`).join(' ');
              return (
                <g key={series.key}>
                  <path d={path} fill="none" stroke={series.color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  {points.map((point, index) => (
                    <circle key={`${series.key}-${point.month}`} cx={x(index)} cy={y(point[series.key])} r="3" fill="#0b1016" stroke={series.color} strokeWidth="2">
                      <title>{`${formatMonth(point.month)}: ${countFormat.format(point[series.key] || 0)} ${series.label.toLowerCase()}`}</title>
                    </circle>
                  ))}
                </g>
              );
            })}
            {points.map((point, index) => (
              (range === 6 || index % 2 === 0 || index === points.length - 1) && (
                <text key={point.month} x={x(index)} y={chart.height - 10} textAnchor="middle" fill="#71717a" fontSize="10" fontFamily="monospace">
                  {formatMonth(point.month)}
                </text>
              )
            ))}
          </svg>
        </div>
      ) : (
        <div className="grid min-h-64 place-items-center px-6 text-center">
          <div>
            <Activity className="mx-auto size-6 text-zinc-700" aria-hidden="true" />
            <p className="mt-3 text-sm font-medium text-zinc-400">No recorded activity in this period</p>
            <p className="mt-1 text-xs text-zinc-600">The chart will populate as enrolments, enquiries or accounts are added.</p>
          </div>
        </div>
      )}
    </section>
  );
}

function LeadPipeline({ stages }) {
  const total = stages.reduce((sum, stage) => sum + stage.count, 0);
  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#0b1016] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-white">Lead pipeline</h2>
          <p className="mt-1 text-xs text-zinc-500">Current enquiry status across all records</p>
        </div>
        <span className="rounded-md border border-white/[0.08] bg-white/[0.03] px-2.5 py-1 font-mono text-xs text-zinc-300">
          {countFormat.format(total)} total
        </span>
      </div>
      {total ? (
        <>
          <div className="mt-6 flex h-2.5 overflow-hidden rounded-full bg-white/[0.05]" aria-label="Lead status distribution">
            {STAGES.map((stage) => {
              const count = stages.find((item) => item.status === stage.key)?.count || 0;
              if (!count) return null;
              return <span key={stage.key} style={{ width: `${(count / total) * 100}%`, backgroundColor: stage.color }} />;
            })}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4">
            {STAGES.map((stage) => {
              const count = stages.find((item) => item.status === stage.key)?.count || 0;
              return (
                <div key={stage.key} className="flex items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2 text-xs text-zinc-400">
                    <span className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: stage.color }} />
                    {stage.label}
                  </span>
                  <span className="font-mono text-xs font-medium tabular-nums text-zinc-200">
                    {countFormat.format(count)} <span className="text-zinc-600">{Math.round((count / total) * 100)}%</span>
                  </span>
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <div className="mt-7 rounded-lg border border-dashed border-white/[0.09] px-4 py-8 text-center">
          <Inbox className="mx-auto size-5 text-zinc-700" aria-hidden="true" />
          <p className="mt-2 text-xs text-zinc-500">No enquiries to triage yet.</p>
        </div>
      )}
    </section>
  );
}

function RankedBars({ title, description, items, labelKey, emptyText, icon: Icon }) {
  const max = Math.max(1, ...items.map((item) => item.count));
  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#0b1016] p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-zinc-400">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-white">{title}</h2>
          <p className="mt-1 text-xs text-zinc-500">{description}</p>
        </div>
      </div>
      {items.length ? (
        <div className="mt-6 grid gap-4">
          {items.map((item) => (
            <div key={item[labelKey]}>
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <span className="truncate text-xs text-zinc-300">{item[labelKey]}</span>
                <span className="font-mono text-[11px] tabular-nums text-zinc-500">{countFormat.format(item.count)}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.05]">
                <div className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-300" style={{ width: `${(item.count / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-lg border border-dashed border-white/[0.09] px-4 py-8 text-center text-xs text-zinc-600">
          {emptyText}
        </div>
      )}
    </section>
  );
}

function DataMap({ data }) {
  const contentCount = data.courses + data.services + data.articles;
  const recordsCount = data.enrollments + data.leads;
  const nodes = [
    { title: 'Public library', value: contentCount, detail: `${data.courses} courses · ${data.services} services · ${data.articles} briefs`, icon: Layers3, tone: 'text-sky-300' },
    { title: 'Incoming records', value: recordsCount, detail: `${data.enrollments} enrolments · ${data.leads} enquiries`, icon: Activity, tone: 'text-amber-300' },
    { title: 'Admin workspace', value: data.users, detail: `${data.users} learner and operator accounts`, icon: ShieldCheck, tone: 'text-emerald-300' },
  ];

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#0b1016] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-white">Data pathways</h2>
          <p className="mt-1 text-xs text-zinc-500">Operational record map · not a conversion funnel</p>
        </div>
        <span className="hidden items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.16em] text-zinc-600 sm:inline-flex">
          <span className="size-1.5 rounded-full bg-emerald-400" /> Live totals
        </span>
      </div>
      <div className="mt-6 grid items-stretch gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-center">
        {nodes.map((node, index) => (
          <div key={node.title} className="contents">
            <div className="flex min-w-0 items-center gap-4 rounded-lg border border-white/[0.07] bg-black/20 p-4">
              <span className={`grid size-10 shrink-0 place-items-center rounded-lg bg-white/[0.04] ${node.tone}`}>
                <node.icon className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium text-zinc-300">{node.title}</p>
                <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-white">{countFormat.format(node.value)}</p>
                <p className="mt-1 truncate text-[10px] text-zinc-600">{node.detail}</p>
              </div>
            </div>
            {index < nodes.length - 1 && (
              <div className="flex justify-center text-zinc-700" aria-hidden="true">
                <ArrowRight className="hidden size-4 md:block" />
                <ArrowDown className="size-4 md:hidden" />
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="mt-4 text-[10px] leading-relaxed text-zinc-600">
        Counts represent distinct record categories and are shown for inventory context; they do not imply user conversion or payment.
      </p>
    </section>
  );
}

function RecentActivity({ enrollments, leads, onNavigate }) {
  const events = useMemo(() => [
    ...enrollments.map((item) => ({ ...item, type: 'enrollment', time: new Date(item.createdAt).getTime() })),
    ...leads.map((item) => ({ ...item, type: 'lead', time: new Date(item.createdAt).getTime() })),
  ].sort((a, b) => b.time - a.time).slice(0, 8), [enrollments, leads]);

  return (
    <section className="rounded-xl border border-white/[0.08] bg-[#0b1016]">
      <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] px-5 py-5 sm:px-6">
        <div>
          <h2 className="text-sm font-semibold text-white">Recent activity</h2>
          <p className="mt-1 text-xs text-zinc-500">Latest records from the enrolment and enquiry queues</p>
        </div>
        <Clock3 className="size-4 text-zinc-500" aria-hidden="true" />
      </div>
      {events.length ? (
        <ol className="divide-y divide-white/[0.05]">
          {events.map((event) => {
            const isLead = event.type === 'lead';
            const Icon = isLead ? BriefcaseBusiness : BookOpen;
            return (
              <li key={`${event.type}-${isLead ? event.id : event.ref}`} className="flex items-center gap-3 px-5 py-3.5 sm:px-6">
                <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${isLead ? 'bg-sky-400/10 text-sky-300' : 'bg-red-400/10 text-red-300'}`}>
                  <Icon className="size-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-zinc-200">{event.name}</p>
                  <p className="mt-0.5 truncate text-[10px] text-zinc-500">
                    {isLead ? `Enquiry · ${event.interest}` : `Enrolment · ${event.courseTitle || event.courseSlug}`}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-[10px] text-zinc-500">{formatDate(event.createdAt)}</p>
                  {isLead && <span className="mt-1 inline-block text-[9px] uppercase tracking-wider text-zinc-600">{event.status}</span>}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="px-5 py-10 text-center text-xs text-zinc-600">No enrolments or enquiries have been recorded.</div>
      )}
      <div className="flex flex-wrap gap-2 border-t border-white/[0.06] px-5 py-3 sm:px-6">
        <Button type="button" size="sm" variant="ghost" className="h-8 text-[10px] text-zinc-400 hover:text-white" onClick={() => onNavigate('enrolments')}>
          Enrolment queue <ArrowUpRight />
        </Button>
        <Button type="button" size="sm" variant="ghost" className="h-8 text-[10px] text-zinc-400 hover:text-white" onClick={() => onNavigate('leads')}>
          Lead queue <ArrowUpRight />
        </Button>
      </div>
    </section>
  );
}

function MetricLoading() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Loading overview" aria-busy="true">
      {Array.from({ length: 4 }, (_, index) => <Skeleton key={index} className="h-36 rounded-xl" />)}
    </div>
  );
}

export default function AdminOverview({ onNavigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [range, setRange] = useState(12);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    setError('');
    try {
      setData(await api.adminOverview());
      setUpdatedAt(new Date());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  if (!data && refreshing) return <MetricLoading />;
  if (!data) return <div role="alert" className="rounded-xl border border-red-500/20 bg-red-500/[0.06] p-5 text-sm text-red-200">{error || 'Overview data is unavailable.'}</div>;

  const metrics = [
    { label: 'Enrolments', value: data.enrollments, period: data.periods.enrollments, icon: Inbox, tone: 'bg-red-400' },
    { label: 'Enquiries', value: data.leads, period: data.periods.leads, icon: BriefcaseBusiness, tone: 'bg-sky-400' },
    { label: 'Accounts', value: data.users, period: data.periods.users, icon: Users, tone: 'bg-emerald-400' },
  ];
  const contentTotal = data.courses + data.services + data.articles;
  const courseTrackItems = data.courseTracks.map((item) => ({ track: item.track, count: item.count }));
  const leadInterestItems = data.leadInterests.map((item) => ({ interest: item.interest, count: item.count }));

  return (
    <div className="grid min-w-0 gap-6">
      {error && <div role="alert" className="rounded-lg border border-amber-500/20 bg-amber-500/[0.06] px-4 py-3 text-xs text-amber-200">{error} · Showing the last loaded snapshot.</div>}

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.24em] text-red-300">Executive briefing</p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">Operations overview</h1>
          <p className="mt-2 max-w-2xl text-sm text-zinc-500">A live view of learning activity, incoming demand, account growth and catalogue coverage.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden text-right sm:block">
            <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-zinc-600">Last updated</p>
            <p className="mt-1 text-[11px] text-zinc-400">{updatedAt ? updatedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Loading'}</p>
          </div>
          <Button type="button" variant="outline" size="sm" className="h-9 border-white/[0.1] bg-white/[0.02] text-zinc-300" onClick={refresh} disabled={refreshing}>
            <RefreshCw className={refreshing ? 'animate-spin' : ''} />
            {refreshing ? 'Refreshing' : 'Refresh'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
        <MetricCard
          label="Catalogue records"
          value={contentTotal}
          detail={`${data.courses} courses · ${data.services} services · ${data.articles} research briefs`}
          icon={Layers3}
          tone="bg-violet-400"
        />
      </div>

      <DataMap data={data} />

      <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,0.8fr)]">
        <ChartPanel activity={data.monthlyActivity || []} range={range} onRangeChange={setRange} />
        <LeadPipeline stages={data.leadPipeline || []} />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <RankedBars
          title="Enrolments by programme"
          description="Most selected courses in the current record set"
          items={data.topCourses || []}
          labelKey="title"
          emptyText="No course enrolments have been recorded."
          icon={BookOpen}
        />
        <RankedBars
          title="Enquiry interests"
          description="Topics requested across incoming leads"
          items={leadInterestItems}
          labelKey="interest"
          emptyText="No enquiry interest data yet."
          icon={BriefcaseBusiness}
        />
        <RankedBars
          title="Course coverage"
          description="Published course records grouped by track"
          items={courseTrackItems}
          labelKey="track"
          emptyText="No course tracks have been published."
          icon={FileText}
        />
      </div>

      <RecentActivity
        enrollments={data.recentEnrollments || []}
        leads={data.recentLeads || []}
        onNavigate={onNavigate}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] pt-4 text-[10px] text-zinc-600">
        <span className="inline-flex items-center gap-2"><CheckCircle2 className="size-3.5 text-emerald-400" /> Metrics are based on stored records; no forecast or payment data is inferred.</span>
        <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-[0.12em]"><CalendarDays className="size-3.5" /> 30-day comparisons · 12-month activity window</span>
      </div>
    </div>
  );
}
