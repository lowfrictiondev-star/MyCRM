import { useMemo, useState } from 'react';
import { DoorOpen, MessageSquare, Mail, UserPlus, Star, TrendingUp, Activity, TrendingDown } from 'lucide-react';
import { DailyActivity } from '../../lib/types';
import { PeriodType, periodRange, formatNumber } from '../../lib/date';
import { computeActivityReport, computeActivityTrend, previousPeriodRange } from '../../lib/reports';
import { PeriodSelector } from '../PeriodSelector';
import { Card, CardHeader, CardBody, EmptyState, Skeleton } from '../ui';
import { AreaChart, BarChart } from '../charts/Charts';

interface ActivityReportsViewProps {
  activities: DailyActivity[];
  loading: boolean;
}

const ACTIVITY_COLORS = {
  doors: '#059669',
  dms: '#f97316',
  emails: '#3b82f6',
  referrals: '#16a34a',
  reviews: '#f59e0b',
};

export function ActivityReportsView({ activities, loading }: ActivityReportsViewProps) {
  const [period, setPeriod] = useState<PeriodType>('monthly');
  const [anchor, setAnchor] = useState<Date>(new Date());

  const report = useMemo(
    () => computeActivityReport(activities, periodRange(anchor, period)),
    [activities, anchor, period]
  );
  const prevReport = useMemo(
    () => computeActivityReport(activities, previousPeriodRange(anchor, period)),
    [activities, anchor, period]
  );
  const trend = useMemo(() => computeActivityTrend(activities, anchor, period), [activities, anchor, period]);

  const hasData = report.total > 0;

  const delta = (curr: number, prev: number) => {
    if (prev === 0 && curr === 0) return { value: 0, up: true, zero: true };
    if (prev === 0) return { value: 100, up: curr > 0, zero: false };
    const d = ((curr - prev) / prev) * 100;
    return { value: d, up: d >= 0, zero: false };
  };

  const statCards = [
    { title: 'Doors Knocked', value: formatNumber(report.doorsKnocked), icon: DoorOpen, tone: 'text-primary-600 bg-primary-50', color: ACTIVITY_COLORS.doors, d: delta(report.doorsKnocked, prevReport.doorsKnocked) },
    { title: 'Cold DMs', value: formatNumber(report.coldDms), icon: MessageSquare, tone: 'text-accent-600 bg-accent-50', color: ACTIVITY_COLORS.dms, d: delta(report.coldDms, prevReport.coldDms) },
    { title: 'Emails', value: formatNumber(report.emails), icon: Mail, tone: 'text-blue-600 bg-blue-50', color: ACTIVITY_COLORS.emails, d: delta(report.emails, prevReport.emails) },
    { title: 'Referrals Asked', value: formatNumber(report.referralsAsked), icon: UserPlus, tone: 'text-success-600 bg-success-50', color: ACTIVITY_COLORS.referrals, d: delta(report.referralsAsked, prevReport.referralsAsked) },
    { title: 'Reviews Asked', value: formatNumber(report.reviewsAsked), icon: Star, tone: 'text-warning-600 bg-warning-50', color: ACTIVITY_COLORS.reviews, d: delta(report.reviewsAsked, prevReport.reviewsAsked) },
  ];

  const breakdownData = [
    { label: 'Doors', value: report.doorsKnocked, color: ACTIVITY_COLORS.doors },
    { label: 'DMs', value: report.coldDms, color: ACTIVITY_COLORS.dms },
    { label: 'Emails', value: report.emails, color: ACTIVITY_COLORS.emails },
    { label: 'Referrals', value: report.referralsAsked, color: ACTIVITY_COLORS.referrals },
    { label: 'Reviews', value: report.reviewsAsked, color: ACTIVITY_COLORS.reviews },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-800 tracking-tight">Activity Reports</h1>
          <p className="text-sm text-ink-500 mt-1">Lead-generation activity indicators over time</p>
        </div>
        <PeriodSelector period={period} anchor={anchor} onChange={(p, a) => { setPeriod(p); setAnchor(a); }} />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}><CardBody><Skeleton className="h-20" /></CardBody></Card>
          ))}
        </div>
      ) : !hasData ? (
        <Card>
          <EmptyState
            icon={<Activity size={28} />}
            title="No activity in this period"
            description="Log activities for the selected period to see activity reporting metrics."
          />
        </Card>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {statCards.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.title} hover className="p-4">
                  <div className="flex items-start justify-between">
                    <div className={`inline-flex p-2 rounded-lg ${s.tone}`}>
                      <Icon size={16} />
                    </div>
                    {!s.d.zero && (
                      <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${s.d.up ? 'text-success-600' : 'text-error-600'}`}>
                        {s.d.up ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                        {Math.abs(s.d.value).toFixed(0)}%
                      </span>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-ink-800 tabular-nums mt-2.5">{s.value}</p>
                  <p className="text-xs text-ink-500 font-medium mt-0.5">{s.title}</p>
                </Card>
              );
            })}
          </div>

          {/* Total trend */}
          <Card>
            <CardHeader
              title="Total Activity Trend"
              subtitle="Sum of all activity indicators over time"
              icon={<TrendingUp size={18} className="text-primary-600" />}
            />
            <CardBody>
              <AreaChart
                data={trend.map((t) => ({ label: t.label, value: t.total }))}
                color={ACTIVITY_COLORS.doors}
                height={240}
                valueFormat={(n) => String(Math.round(n))}
              />
            </CardBody>
          </Card>

          {/* Breakdown bar chart */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader
                title="Activity Breakdown"
                subtitle={`Total: ${formatNumber(report.total)} actions`}
                icon={<Activity size={18} className="text-accent-600" />}
              />
              <CardBody>
                <BarChart
                  data={breakdownData}
                  valueFormat={(n) => String(Math.round(n))}
                  height={220}
                />
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Outreach Volume Trend"
                subtitle="Doors, DMs, and Emails over time"
                icon={<DoorOpen size={18} className="text-primary-600" />}
              />
              <CardBody className="space-y-4">
                <TrendLine label="Doors Knocked" color={ACTIVITY_COLORS.doors} data={trend.map((t) => t.doors)} />
                <TrendLine label="Cold DMs" color={ACTIVITY_COLORS.dms} data={trend.map((t) => t.dms)} />
                <TrendLine label="Emails" color={ACTIVITY_COLORS.emails} data={trend.map((t) => t.emails)} />
                <TrendLine label="Referrals Asked" color={ACTIVITY_COLORS.referrals} data={trend.map((t) => t.referrals)} />
                <TrendLine label="Reviews Asked" color={ACTIVITY_COLORS.reviews} data={trend.map((t) => t.reviews)} />
              </CardBody>
            </Card>
          </div>

          {/* Period-summary table */}
          <Card>
            <CardHeader title="Period Summary" subtitle="Raw counts behind the chart above" icon={<Activity size={18} className="text-ink-500" />} />
            <CardBody className="px-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wide text-ink-500 border-y border-ink-100">
                      <th className="text-left font-semibold px-5 py-2.5">Activity</th>
                      <th className="text-right font-semibold px-5 py-2.5">This Period</th>
                      <th className="text-right font-semibold px-5 py-2.5">Previous</th>
                      <th className="text-right font-semibold px-5 py-2.5">Change</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                    <ActivityRow label="Doors Knocked" current={report.doorsKnocked} previous={prevReport.doorsKnocked} />
                    <ActivityRow label="Cold DMs" current={report.coldDms} previous={prevReport.coldDms} />
                    <ActivityRow label="Emails" current={report.emails} previous={prevReport.emails} />
                    <ActivityRow label="Referrals Asked" current={report.referralsAsked} previous={prevReport.referralsAsked} />
                    <ActivityRow label="Reviews Asked" current={report.reviewsAsked} previous={prevReport.reviewsAsked} />
                    <tr className="bg-primary-50/40 font-bold">
                      <td className="px-5 py-3 text-ink-800">Total</td>
                      <td className="px-5 py-3 text-right tabular-nums text-ink-800">{formatNumber(report.total)}</td>
                      <td className="px-5 py-3 text-right tabular-nums text-ink-500">{formatNumber(prevReport.total)}</td>
                      <td className="px-5 py-3 text-right text-ink-600">
                        {prevReport.total === 0 ? (report.total > 0 ? '+' : '0') : `${report.total - prevReport.total > 0 ? '+' : ''}${formatNumber(report.total - prevReport.total)}`}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}

function TrendLine({ label, color, data }: { label: string; color: string; data: number[] }) {
  const max = Math.max(1, ...data);
  const barH = 64;
  const width = 100;
  const stepX = data.length > 1 ? width / (data.length - 1) : width;
  const points = data.map((v, i) => ({ x: i * stepX, y: barH - (v / max) * barH }));
  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold text-ink-600">{label}</span>
        <span className="text-xs font-bold text-ink-800 tabular-nums">{data.reduce((a, b) => a + b, 0)}</span>
      </div>
      <svg viewBox={`0 0 ${width} ${barH}`} className="w-full h-12" preserveAspectRatio="none">
        <path d={linePath} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r="1.5" fill={color} />
        ))}
      </svg>
    </div>
  );
}

function ActivityRow({ label, current, previous }: { label: string; current: number; previous: number }) {
  const change = current - previous;
  const up = change >= 0;
  return (
    <tr>
      <td className="px-5 py-2.5 font-semibold text-ink-700">{label}</td>
      <td className="px-5 py-2.5 text-right tabular-nums font-bold text-ink-800">{formatNumber(current)}</td>
      <td className="px-5 py-2.5 text-right tabular-nums text-ink-500">{formatNumber(previous)}</td>
      <td className={`px-5 py-2.5 text-right tabular-nums font-semibold ${change === 0 ? 'text-ink-400' : up ? 'text-success-600' : 'text-error-600'}`}>
        {change === 0 ? '—' : `${up ? '+' : ''}${formatNumber(change)}`}
      </td>
    </tr>
  );
}
