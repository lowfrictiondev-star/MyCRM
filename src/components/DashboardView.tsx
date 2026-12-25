import { useMemo } from 'react';
import {
  CalendarDays,
  Target,
  DollarSign,
  TrendingUp,
  Users,
  Activity,
  ArrowRight,
  Plus,
  DoorOpen,
} from 'lucide-react';
import { Lead, DailyActivity, Disposition, DISPOSITION_LABELS } from '../lib/types';
import {
  periodRange,
  formatCurrency,
  formatPercent,
  formatNumber,
  parseDate,
} from '../lib/date';
import { computeLeadReport, computeLeadTrend, computeActivityReport, computeActivityTrend, computePipeline } from '../lib/reports';
import { Card, CardHeader, CardBody, Button, Skeleton, EmptyState, Badge } from './ui';
import { Sparkline } from './charts/Charts';
import { View } from './Sidebar';

interface DashboardViewProps {
  leads: Lead[];
  activities: DailyActivity[];
  loading: boolean;
  onNavigate: (view: View) => void;
  onAddLead: () => void;
}

const dispositionTone: Record<Disposition, 'success' | 'error' | 'warning'> = {
  closed: 'success',
  lost: 'error',
  'follow-up': 'warning',
};

export function DashboardView({ leads, activities, loading, onNavigate, onAddLead }: DashboardViewProps) {
  const now = new Date();
  const todayRange = periodRange(now, 'daily');
  const weekRange = periodRange(now, 'weekly');
  const monthRange = periodRange(now, 'monthly');

  const todayReport = useMemo(() => computeLeadReport(leads, todayRange), [leads, todayRange.start.getTime()]);
  const weekReport = useMemo(() => computeLeadReport(leads, weekRange), [leads, weekRange.start.getTime()]);
  const monthReport = useMemo(() => computeLeadReport(leads, monthRange), [leads, monthRange.start.getTime()]);
  const monthTrend = useMemo(() => computeLeadTrend(leads, now, 'monthly'), [leads, now.getMonth(), now.getFullYear()]);
  const weekActivity = useMemo(() => computeActivityReport(activities, weekRange), [activities, weekRange.start.getTime()]);
  const weekActivityTrend = useMemo(() => computeActivityTrend(activities, now, 'weekly'), [activities, now.getDate()]);
  const pipeline = useMemo(() => computePipeline(leads), [leads]);

  const recentLeads = useMemo(() => [...leads].slice(0, 5), [leads]);

  const greeting = (() => {
    const h = now.getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  const kpiCards = [
    {
      title: 'Week Appointments',
      value: formatNumber(weekReport.appointments),
      detail: `${formatPercent(weekReport.showRate)} show rate`,
      icon: CalendarDays,
      tone: 'text-primary-600 bg-primary-50',
      spark: monthTrend.slice(-7).map((t) => t.appointments),
      color: '#059669',
    },
    {
      title: 'Week Close Rate',
      value: formatPercent(weekReport.closeRate),
      detail: `${weekReport.closedCount} deals closed`,
      icon: Target,
      tone: 'text-success-600 bg-success-50',
      spark: monthTrend.slice(-7).map((t) => t.closed),
      color: '#16a34a',
    },
    {
      title: 'Month Commission',
      value: formatCurrency(monthReport.expectedGrossCommission),
      detail: `${monthReport.closedCount} closed this month`,
      icon: DollarSign,
      tone: 'text-warning-600 bg-warning-50',
      spark: monthTrend.map((t) => t.commission),
      color: '#f59e0b',
    },
    {
      title: 'Week Activity',
      value: formatNumber(weekActivity.total),
      detail: `${weekActivity.doorsKnocked} doors knocked`,
      icon: Activity,
      tone: 'text-accent-600 bg-accent-50',
      spark: weekActivityTrend.map((t) => t.total),
      color: '#f97316',
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Hero */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-ink-800 to-ink-900 text-white p-6 sm:p-8 shadow-lift">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: 'radial-gradient(circle at 20% 20%, rgba(16, 185, 129, 0.4), transparent 50%), radial-gradient(circle at 80% 80%, rgba(249, 115, 22, 0.25), transparent 50%)',
        }} />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-primary-300 text-sm font-semibold tracking-wide uppercase">{greeting}</p>
            <h1 className="text-3xl sm:text-4xl font-bold mt-1 tracking-tight">
              You have <span className="text-primary-300">{weekReport.appointments}</span> appointments this week
            </h1>
            <p className="text-ink-300 mt-2 text-sm">
              {weekReport.closedCount > 0
                ? `${weekReport.closedCount} deals closed · ${formatCurrency(weekReport.expectedGrossCommission)} in expected commission`
                : 'Get out there and start closing some deals.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={onAddLead} icon={<Plus size={16} />}>
              Add Lead
            </Button>
            <Button variant="secondary" onClick={() => onNavigate('reports')} icon={<TrendingUp size={16} />}>
              View Reports
            </Button>
          </div>
        </div>

        {/* In-hero pipeline stats */}
        <div className="relative grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t border-white/10">
          <HeroStat label="Today's Appointments" value={formatNumber(todayReport.appointments)} />
          <HeroStat label="Pipeline (Closed, not installed)" value={formatNumber(pipeline.closedNotInstalled)} />
          <HeroStat label="Pending Commission" value={formatCurrency(pipeline.pendingCommission)} />
          <HeroStat label="Total Leads" value={formatNumber(leads.length)} />
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}>
                <CardBody><Skeleton className="h-24" /></CardBody>
              </Card>
            ))
          : kpiCards.map((c) => {
              const Icon = c.icon;
              return (
                <Card key={c.title} hover className="p-4">
                  <div className="flex items-start justify-between">
                    <div className={`inline-flex p-2 rounded-lg ${c.tone}`}>
                      <Icon size={16} />
                    </div>
                    <Sparkline data={c.spark.length ? c.spark : [0, 0]} width={80} height={28} color={c.color} />
                  </div>
                  <p className="text-2xl font-bold text-ink-800 tabular-nums mt-2.5">{c.value}</p>
                  <p className="text-xs text-ink-500 font-medium mt-0.5">{c.title}</p>
                  <p className="text-[10px] text-ink-400 mt-0.5">{c.detail}</p>
                </Card>
              );
            })}
      </div>

      {/* Month trend chart */}
      <Card>
        <CardHeader
          title="This Month at a Glance"
          subtitle="Appointments and closes across the month"
          icon={<TrendingUp size={18} className="text-primary-600" />}
          action={
            <Button variant="ghost" size="sm" onClick={() => onNavigate('reports')} icon={<ArrowRight size={14} />}>
              View Full Report
            </Button>
          }
        />
        <CardBody>
          {monthTrend.some((t) => t.appointments > 0) ? (
            <svg viewBox="0 0 600 160" className="w-full h-auto" preserveAspectRatio="none">
              {/* area */}
              {(() => {
                const data = monthTrend;
                const max = Math.max(1, ...data.map((d) => d.appointments));
                const stepX = data.length > 1 ? 560 / (data.length - 1) : 560;
                const points = data.map((d, i) => ({
                  x: 20 + i * stepX,
                  y: 130 - (d.appointments / max) * 110,
                  label: d.label,
                  value: d.appointments,
                }));
                const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
                const areaPath = `${linePath} L ${points[points.length - 1].x} 130 L ${points[0].x} 130 Z`;
                return (
                  <>
                    <defs>
                      <linearGradient id="dash-area" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#059669" stopOpacity="0.25" />
                        <stop offset="100%" stopColor="#059669" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path d={areaPath} fill="url(#dash-area)" />
                    <path d={linePath} fill="none" stroke="#059669" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
                    {points.map((p, i) => (
                      <g key={i} className="group">
                        <circle cx={p.x} cy={p.y} r="3" fill="white" stroke="#059669" strokeWidth="2" />
                        {(i % Math.ceil(points.length / 8) === 0 || i === points.length - 1) && (
                          <text x={p.x} y={148} textAnchor="middle" className="fill-ink-400" fontSize="9">
                            {p.label}
                          </text>
                        )}
                      </g>
                    ))}
                  </>
                );
              })()}
            </svg>
          ) : (
            <EmptyState
              icon={<TrendingUp size={24} />}
              title="No activity this month yet"
              description="Add leads and log activities to see your pipeline trends here."
            />
          )}
        </CardBody>
      </Card>

      {/* Recent leads */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recent Leads"
            subtitle="Latest additions to your pipeline"
            icon={<Users size={18} className="text-primary-600" />}
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigate('leads')} icon={<ArrowRight size={14} />}>
                View All
              </Button>
            }
          />
          <CardBody className="px-0">
            {loading ? (
              <div className="px-5 space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-12" />
                ))}
              </div>
            ) : recentLeads.length === 0 ? (
              <EmptyState
                icon={<Users size={24} />}
                title="No leads yet"
                description="Add your first lead to see it here."
                action={
                  <Button onClick={onAddLead} icon={<Plus size={16} />}>
                    Add Lead
                  </Button>
                }
              />
            ) : (
              <div className="divide-y divide-ink-100">
                {recentLeads.map((l) => {
                  const appt = parseDate(l.appointment_date);
                  return (
                    <button
                      key={l.id}
                      onClick={() => onNavigate('leads')}
                      className="w-full flex items-center gap-3 px-5 py-3 hover:bg-ink-50/70 transition-colors text-left"
                    >
                      <div className="h-9 w-9 rounded-full bg-gradient-to-br from-ink-200 to-ink-300 text-ink-600 flex items-center justify-center font-bold text-xs shrink-0">
                        {l.first_name[0]?.toUpperCase()}
                        {l.last_name[0]?.toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-ink-800 truncate">
                          {l.first_name} {l.last_name}
                        </p>
                        <p className="text-xs text-ink-400">
                          {appt ? appt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'No appointment'}
                        </p>
                      </div>
                      <Badge tone={dispositionTone[l.disposition]} dot>
                        {DISPOSITION_LABELS[l.disposition]}
                      </Badge>
                    </button>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>

        {/* This week outreach */}
        <Card>
          <CardHeader
            title="This Week Outreach"
            subtitle="Activity indicators"
            icon={<DoorOpen size={18} className="text-accent-600" />}
            action={
              <Button variant="ghost" size="sm" onClick={() => onNavigate('activity-reports')} icon={<ArrowRight size={14} />}>
                Reports
              </Button>
            }
          />
          <CardBody className="space-y-3">
            <OutreachRow label="Doors Knocked" value={weekActivity.doorsKnocked} color="#059669" max={Math.max(1, weekActivity.doorsKnocked, weekActivity.coldDms, weekActivity.emails)} />
            <OutreachRow label="Cold DMs" value={weekActivity.coldDms} color="#f97316" max={Math.max(1, weekActivity.doorsKnocked, weekActivity.coldDms, weekActivity.emails)} />
            <OutreachRow label="Emails" value={weekActivity.emails} color="#3b82f6" max={Math.max(1, weekActivity.doorsKnocked, weekActivity.coldDms, weekActivity.emails)} />
            <OutreachRow label="Referrals Asked" value={weekActivity.referralsAsked} color="#16a34a" max={Math.max(1, weekActivity.doorsKnocked, weekActivity.coldDms, weekActivity.emails)} />
            <OutreachRow label="Reviews Asked" value={weekActivity.reviewsAsked} color="#f59e0b" max={Math.max(1, weekActivity.doorsKnocked, weekActivity.coldDms, weekActivity.emails)} />
          </CardBody>
        </Card>
      </div>
    </div>
  );
}

function HeroStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-widest text-ink-400 font-semibold">{label}</p>
      <p className="text-xl font-bold text-white mt-0.5 tabular-nums">{value}</p>
    </div>
  );
}

function OutreachRow({ label, value, color, max }: { label: string; value: number; color: string; max: number }) {
  const pct = max > 0 ? (value / max) * 100 : 0;
  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-xs font-semibold text-ink-600">{label}</span>
        <span className="text-xs font-bold text-ink-800 tabular-nums">{value}</span>
      </div>
      <div className="h-2 rounded-full bg-ink-100 overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}
