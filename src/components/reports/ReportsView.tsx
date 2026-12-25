import { useMemo, useState } from 'react';
import { CalendarDays, Users, Eye, Presentation, Target, DollarSign, TrendingUp, PieChart, BarChart3, TrendingDown, Wrench } from 'lucide-react';
import { Lead } from '../../lib/types';
import { PeriodType, periodRange, formatCurrency, formatPercent, formatNumber } from '../../lib/date';
import { computeLeadReport, computeLeadTrend, previousPeriodRange, LeadReport } from '../../lib/reports';
import { PeriodSelector } from '../PeriodSelector';
import { Card, CardHeader, CardBody } from '../ui';
import { AreaChart, BarChart, DonutChart } from '../charts/Charts';
import { EmptyState } from '../ui/EmptyState';

interface ReportsViewProps {
  leads: Lead[];
}

const SOURCE_COLORS: Record<string, string> = {
  company: '#059669',
  self: '#f97316',
  referral: '#3b82f6',
  paid: '#eab308',
};

const DEAL_TYPE_COLORS: Record<string, string> = {
  loan: '#059669',
  VPP: '#f97316',
  unknown: '#94a3b8',
};

export function ReportsView({ leads }: ReportsViewProps) {
  const [period, setPeriod] = useState<PeriodType>('monthly');
  const [anchor, setAnchor] = useState<Date>(new Date());

  const report = useMemo(() => computeLeadReport(leads, periodRange(anchor, period)), [leads, anchor, period]);
  const prevReport = useMemo(() => computeLeadReport(leads, previousPeriodRange(anchor, period)), [leads, anchor, period]);
  const trend = useMemo(() => computeLeadTrend(leads, anchor, period), [leads, anchor, period]);

  const hasData = report.totalLeads > 0;

  const delta = (curr: number, prev: number): { value: number; up: boolean; zero: boolean } => {
    if (prev === 0 && curr === 0) return { value: 0, up: true, zero: true };
    if (prev === 0) return { value: 100, up: curr > 0, zero: false };
    const d = ((curr - prev) / prev) * 100;
    return { value: d, up: d >= 0, zero: false };
  };

  const sourceData = (['company', 'self', 'referral', 'paid'] as const).map((s) => ({
    label: s.charAt(0).toUpperCase() + s.slice(1),
    value: report.appointmentsBySource[s],
    color: SOURCE_COLORS[s],
  })).filter((d) => d.value > 0);

  const showRateBySourceData = (['company', 'self', 'referral', 'paid'] as const).map((s) => ({
    label: s.charAt(0).toUpperCase() + s.slice(1),
    value: Math.round(report.showRateBySource[s]),
    color: SOURCE_COLORS[s],
  }));

  const presentationRateBySourceData = (['company', 'self', 'referral', 'paid'] as const).map((s) => ({
    label: s.charAt(0).toUpperCase() + s.slice(1),
    value: Math.round(report.presentationRateBySource[s]),
    color: SOURCE_COLORS[s],
  }));

  const closeRateBySourceData = (['company', 'self', 'referral', 'paid'] as const).map((s) => ({
    label: s.charAt(0).toUpperCase() + s.slice(1),
    value: Math.round(report.closeRateBySource[s]),
    color: SOURCE_COLORS[s],
  }));

  const installRateBySourceData = (['company', 'self', 'referral', 'paid'] as const).map((s) => ({
    label: s.charAt(0).toUpperCase() + s.slice(1),
    value: Math.round(report.installRateBySource[s]),
    color: SOURCE_COLORS[s],
  }));

  const commissionBySourceData = (['company', 'self', 'referral', 'paid'] as const).map((s) => ({
    label: s.charAt(0).toUpperCase() + s.slice(1),
    value: Math.round(report.commissionBySource[s]),
    color: SOURCE_COLORS[s],
  }));

  const avgCommissionBySourceData = (['company', 'self', 'referral', 'paid'] as const).map((s) => ({
    label: s.charAt(0).toUpperCase() + s.slice(1),
    value: Math.round(report.avgCommissionBySource[s]),
    color: SOURCE_COLORS[s],
  }));

  const commissionByTypeData = Object.entries(report.expectedCommissionByDealType).map(([k, v]) => ({
    label: k === 'unknown' ? 'Not set' : k,
    value: Math.round(v),
    color: DEAL_TYPE_COLORS[k] || '#94a3b8',
  }));

  const statCards = [
    {
      title: 'Appointments',
      value: formatNumber(report.appointments),
      icon: CalendarDays,
      tone: 'text-primary-600 bg-primary-50',
      delta: delta(report.appointments, prevReport.appointments),
    },
    {
      title: 'Show Rate',
      value: formatPercent(report.showRate),
      icon: Eye,
      tone: 'text-blue-600 bg-blue-50',
      delta: delta(report.showRate, prevReport.showRate),
      isPercent: true,
    },
    {
      title: 'Presentation Rate',
      value: formatPercent(report.presentationRate),
      icon: Presentation,
      tone: 'text-accent-600 bg-accent-50',
      delta: delta(report.presentationRate, prevReport.presentationRate),
      isPercent: true,
    },
    {
      title: 'Close Rate (to Presentation)',
      value: formatPercent(report.closeRate),
      icon: Target,
      tone: 'text-success-600 bg-success-50',
      delta: delta(report.closeRate, prevReport.closeRate),
      isPercent: true,
    },
    {
      title: 'Overall Close Rate',
      value: formatPercent(report.overallCloseRate),
      icon: Target,
      tone: 'text-primary-600 bg-primary-50',
      delta: delta(report.overallCloseRate, prevReport.overallCloseRate),
      isPercent: true,
    },
    {
      title: 'Install Rate',
      value: formatPercent(report.installRate),
      icon: Wrench,
      tone: 'text-accent-600 bg-accent-50',
      delta: delta(report.installRate, prevReport.installRate),
      isPercent: true,
    },
    {
      title: 'Expected Commission',
      value: formatCurrency(report.expectedGrossCommission),
      icon: DollarSign,
      tone: 'text-warning-600 bg-warning-50',
      delta: delta(report.expectedGrossCommission, prevReport.expectedGrossCommission),
    },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-800 tracking-tight">Lead Reports</h1>
          <p className="text-sm text-ink-500 mt-1">Performance metrics computed from your lead pipeline</p>
        </div>
        <PeriodSelector period={period} anchor={anchor} onChange={(p, a) => { setPeriod(p); setAnchor(a); }} />
      </div>

      {!hasData ? (
        <Card>
          <EmptyState
            icon={<BarChart3 size={28} />}
            title="No leads in this period"
            description="There are no appointments scheduled in the selected period. Try a wider range or add leads to see metrics."
          />
        </Card>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {statCards.map((s) => {
              const Icon = s.icon;
              return (
                <Card key={s.title} hover className="p-4">
                  <div className="flex items-start justify-between">
                    <div className={`inline-flex p-2 rounded-lg ${s.tone}`}>
                      <Icon size={16} />
                    </div>
                    {!s.delta.zero && (
                      <span className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${s.delta.up ? 'text-success-600' : 'text-error-600'}`}>
                        {s.delta.up ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                        {Math.abs(s.delta.value).toFixed(0)}%
                      </span>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-ink-800 tabular-nums mt-2.5">{s.value}</p>
                  <p className="text-xs text-ink-500 font-medium mt-0.5">{s.title}</p>
                </Card>
              );
            })}
          </div>

          {/* Appointment Trend */}
          <Card>
            <CardHeader
              title="Appointments Trend"
              subtitle={`Appointments and closes over time`}
              icon={<TrendingUp size={18} className="text-primary-600" />}
            />
            <CardBody>
              <AreaChart
                data={trend.map((t) => ({ label: t.label, value: t.appointments }))}
                color={SOURCE_COLORS.company}
                height={240}
                valueFormat={(n) => String(Math.round(n))}
              />
            </CardBody>
          </Card>

          {/* Conversion Funnel */}
          <Card>
            <CardHeader
              title="Conversion Funnel"
              subtitle="Appointment to Show to Presentation to Close"
              icon={<TrendingUp size={18} className="text-primary-600" />}
            />
            <CardBody>
              <ConversionFunnel report={report} />
            </CardBody>
          </Card>

          {/* 2-column: Appointments by source % + Expected Commission by type */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader
                title="Appointments by Source"
                subtitle="Company vs Self-Generated vs Referral vs Paid"
                icon={<PieChart size={18} className="text-primary-600" />}
              />
              <CardBody>
                <DonutChart
                  data={sourceData}
                  centerLabel="Total"
                  centerValue={String(report.appointments)}
                />
                <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {(['company', 'self', 'referral', 'paid'] as const).map((s) => (
                    <div key={s} className="text-center p-2.5 rounded-lg bg-ink-50">
                      <p className="text-xs font-semibold text-ink-500 capitalize">{s}</p>
                      <p className="text-lg font-bold text-ink-800 tabular-nums">
                        {formatPercent(report.appointmentsBySourcePct[s], 0)}
                      </p>
                      <p className="text-[10px] text-ink-400">{report.appointmentsBySource[s]} appts</p>
                    </div>
                  ))}
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Expected Commission by Deal Type"
                subtitle={`Distribution of ${formatCurrency(report.expectedGrossCommission)} gross`}
                icon={<DollarSign size={18} className="text-warning-600" />}
              />
              <CardBody>
                <BarChart
                  data={commissionByTypeData}
                  color={DEAL_TYPE_COLORS.loan}
                  valueFormat={(n) => formatCurrency(n)}
                  horizontal
                  height={Math.max(160, commissionByTypeData.length * 40 + 40)}
                />
              </CardBody>
            </Card>
          </div>

          {/* Show / Presentation / Close rates by source */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <Card>
              <CardHeader
                title="Show Rate by Source"
                subtitle={`Overall: ${formatPercent(report.showRate)}`}
                icon={<Eye size={18} className="text-blue-600" />}
              />
              <CardBody>
                <BarChart
                  data={showRateBySourceData}
                  valueFormat={(n) => `${Math.round(n)}%`}
                  height={180}
                  color="#3b82f6"
                />
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Presentation Rate by Source"
                subtitle={`Presentations per appointment · Overall: ${formatPercent(report.appointments ? (report.totalPresentationRate.presentations / report.appointments) * 100 : 0)}`}
                icon={<Presentation size={18} className="text-accent-600" />}
              />
              <CardBody>
                <BarChart
                  data={presentationRateBySourceData}
                  valueFormat={(n) => `${Math.round(n)}%`}
                  height={180}
                  color="#f97316"
                />
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Close Rate by Source"
                subtitle={`Overall: ${formatPercent(report.overallCloseRate)}`}
                icon={<Target size={18} className="text-success-600" />}
              />
              <CardBody>
                <BarChart
                  data={closeRateBySourceData}
                  valueFormat={(n) => `${Math.round(n)}%`}
                  height={180}
                  color="#16a34a"
                />
              </CardBody>
            </Card>
          </div>

          {/* Install Rate by Source + Commission by Source */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader
                title="Install Rate by Source"
                subtitle={`Overall: ${formatPercent(report.installRate)} · installed / closed`}
                icon={<Wrench size={18} className="text-accent-600" />}
              />
              <CardBody>
                <BarChart
                  data={installRateBySourceData}
                  valueFormat={(n) => `${Math.round(n)}%`}
                  height={180}
                  color="#f97316"
                />
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                title="Gross Commission by Source"
                subtitle={`Total: ${formatCurrency(report.expectedGrossCommission)}`}
                icon={<DollarSign size={18} className="text-warning-600" />}
              />
              <CardBody>
                <BarChart
                  data={commissionBySourceData}
                  valueFormat={(n) => formatCurrency(n)}
                  height={180}
                  color="#f59e0b"
                />
              </CardBody>
            </Card>
          </div>

          {/* Average Commission by Source */}
          <Card>
            <CardHeader
              title="Average Commission by Source"
              subtitle="Average expected commission per closed deal"
              icon={<DollarSign size={18} className="text-success-600" />}
            />
            <CardBody>
              <BarChart
                data={avgCommissionBySourceData}
                valueFormat={(n) => formatCurrency(n)}
                height={180}
                color="#16a34a"
              />
            </CardBody>
          </Card>

          {/* Commission Trend */}
          <Card>
            <CardHeader
              title="Expected Commission Trend"
              subtitle="Gross commission payout over time"
              icon={<DollarSign size={18} className="text-warning-600" />}
            />
            <CardBody>
              <AreaChart
                data={trend.map((t) => ({ label: t.label, value: t.commission }))}
                color="#f59e0b"
                height={220}
                valueFormat={(n) => formatCurrency(n)}
              />
            </CardBody>
          </Card>

          {/* Detail breakdown table */}
          <Card>
            <CardHeader title="Period Summary Breakdown" subtitle="Raw numbers behind the metrics above" icon={<Users size={18} className="text-ink-500" />} />
            <CardBody className="px-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wide text-ink-500 border-y border-ink-100">
                      <th className="text-left font-semibold px-5 py-2.5">Metric</th>
                      <th className="text-right font-semibold px-5 py-2.5">Value</th>
                      <th className="text-right font-semibold px-5 py-2.5">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                    <SummaryRow label="Total leads" value={formatNumber(report.totalLeads)} detail="leads in period" />
                    <SummaryRow label="Appointments" value={formatNumber(report.appointments)} detail={`${report.appointments} scheduled`} />
                    <SummaryRow label="Company appointments" value={formatPercent(report.appointmentsBySourcePct.company, 0)} detail={`${report.appointmentsBySource.company} appts`} />
                    <SummaryRow label="Self-generated appointments" value={formatPercent(report.appointmentsBySourcePct.self, 0)} detail={`${report.appointmentsBySource.self} appts`} />
                    <SummaryRow label="Referral appointments" value={formatPercent(report.appointmentsBySourcePct.referral, 0)} detail={`${report.appointmentsBySource.referral} appts`} />
                    <SummaryRow label="Paid appointments" value={formatPercent(report.appointmentsBySourcePct.paid, 0)} detail={`${report.appointmentsBySource.paid} appts`} />
                    <SummaryRow label="Show rate" value={formatPercent(report.showRate)} detail={`${report.totalShowRate.shows}/${report.totalShowRate.appointments} showed`} />
                    <SummaryRow label="Company show rate" value={formatPercent(report.showRateBySource.company)} detail={`${report.appointmentsBySource.company} appts`} />
                    <SummaryRow label="Self-gen show rate" value={formatPercent(report.showRateBySource.self)} detail={`${report.appointmentsBySource.self} appts`} />
                    <SummaryRow label="Referral show rate" value={formatPercent(report.showRateBySource.referral)} detail={`${report.appointmentsBySource.referral} appts`} />
                    <SummaryRow label="Paid show rate" value={formatPercent(report.showRateBySource.paid)} detail={`${report.appointmentsBySource.paid} appts`} />
                    <SummaryRow label="Presentation rate" value={formatPercent(report.presentationRate)} detail={`${report.totalPresentationRate.presentations}/${report.appointments} appts`} />
                    <SummaryRow label="Company presentation rate" value={formatPercent(report.presentationRateBySource.company)} detail={`${report.appointmentsBySource.company} appts`} />
                    <SummaryRow label="Self-gen presentation rate" value={formatPercent(report.presentationRateBySource.self)} detail={`${report.appointmentsBySource.self} appts`} />
                    <SummaryRow label="Referral presentation rate" value={formatPercent(report.presentationRateBySource.referral)} detail={`${report.appointmentsBySource.referral} appts`} />
                    <SummaryRow label="Paid presentation rate" value={formatPercent(report.presentationRateBySource.paid)} detail={`${report.appointmentsBySource.paid} appts`} />
                    <SummaryRow label="Close rate (to presentation)" value={formatPercent(report.closeRate)} detail={`${report.totalCloseRate.closed}/${report.totalPresentationRate.presentations} closed`} />
                    <SummaryRow label="Overall close rate" value={formatPercent(report.overallCloseRate)} detail={`${report.closedCount}/${report.appointments} closed`} />
                    <SummaryRow label="Company close rate" value={formatPercent(report.closeRateBySource.company)} detail={`${report.closedBySource.company}/${report.appointmentsBySource.company} closed`} />
                    <SummaryRow label="Self-gen close rate" value={formatPercent(report.closeRateBySource.self)} detail={`${report.closedBySource.self}/${report.appointmentsBySource.self} closed`} />
                    <SummaryRow label="Referral close rate" value={formatPercent(report.closeRateBySource.referral)} detail={`${report.closedBySource.referral}/${report.appointmentsBySource.referral} closed`} />
                    <SummaryRow label="Paid close rate" value={formatPercent(report.closeRateBySource.paid)} detail={`${report.closedBySource.paid}/${report.appointmentsBySource.paid} closed`} />
                    <SummaryRow label="Install rate" value={formatPercent(report.installRate)} detail={`${report.totalInstallRate.installed}/${report.totalInstallRate.closed} installed`} />
                    <SummaryRow label="Company install rate" value={formatPercent(report.installRateBySource.company)} detail={`${report.installedBySource.company}/${report.closedBySource.company} installed`} />
                    <SummaryRow label="Self-gen install rate" value={formatPercent(report.installRateBySource.self)} detail={`${report.installedBySource.self}/${report.closedBySource.self} installed`} />
                    <SummaryRow label="Referral install rate" value={formatPercent(report.installRateBySource.referral)} detail={`${report.installedBySource.referral}/${report.closedBySource.referral} installed`} />
                    <SummaryRow label="Paid install rate" value={formatPercent(report.installRateBySource.paid)} detail={`${report.installedBySource.paid}/${report.closedBySource.paid} installed`} />
                    <SummaryRow label="Closed" value={formatNumber(report.closedCount)} detail={`of ${report.appointments} appts`} />
                    <SummaryRow label="Lost" value={formatNumber(report.lostCount)} detail="disposition: lost" />
                    <SummaryRow label="Follow-up" value={formatNumber(report.followUpCount)} detail="disposition: follow-up" />
                    <SummaryRow label="Installed" value={formatNumber(report.installedCount)} detail="deals installed" />
                    <SummaryRow label="Company gross commission" value={formatCurrency(report.commissionBySource.company)} detail={`${report.closedBySource.company} closed`} />
                    <SummaryRow label="Self-gen gross commission" value={formatCurrency(report.commissionBySource.self)} detail={`${report.closedBySource.self} closed`} />
                    <SummaryRow label="Referral gross commission" value={formatCurrency(report.commissionBySource.referral)} detail={`${report.closedBySource.referral} closed`} />
                    <SummaryRow label="Paid gross commission" value={formatCurrency(report.commissionBySource.paid)} detail={`${report.closedBySource.paid} closed`} />
                    <SummaryRow label="Company avg commission" value={formatCurrency(report.avgCommissionBySource.company)} detail={`${report.closedBySource.company} deals`} />
                    <SummaryRow label="Self-gen avg commission" value={formatCurrency(report.avgCommissionBySource.self)} detail={`${report.closedBySource.self} deals`} />
                    <SummaryRow label="Referral avg commission" value={formatCurrency(report.avgCommissionBySource.referral)} detail={`${report.closedBySource.referral} deals`} />
                    <SummaryRow label="Paid avg commission" value={formatCurrency(report.avgCommissionBySource.paid)} detail={`${report.closedBySource.paid} deals`} />
                    <SummaryRow label="Expected gross commission" value={formatCurrency(report.expectedGrossCommission)} detail={`${report.closedCount} closed deals`} highlight />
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

function SummaryRow({ label, value, detail, highlight }: { label: string; value: string; detail: string; highlight?: boolean }) {
  return (
    <tr className={highlight ? 'bg-primary-50/40' : ''}>
      <td className="px-5 py-2.5 font-semibold text-ink-700">{label}</td>
      <td className="px-5 py-2.5 text-right tabular-nums font-bold text-ink-800">{value}</td>
      <td className="px-5 py-2.5 text-right text-xs text-ink-400">{detail}</td>
    </tr>
  );
}

function ConversionFunnel({ report }: { report: LeadReport }) {
  const stages = [
    { label: 'Appointments', count: report.appointments, color: '#059669' },
    { label: 'Shows', count: report.totalShowRate.shows, color: '#3b82f6' },
    { label: 'Presentations', count: report.totalPresentationRate.presentations, color: '#f97316' },
    { label: 'Closes', count: report.closedCount, color: '#16a34a' },
  ];

  const max = Math.max(1, ...stages.map((s) => s.count));
  const conversions = [
    { from: 'Appointments', to: 'Shows', rate: report.showRate, detail: `${report.totalShowRate.shows}/${report.appointments}` },
    { from: 'Shows', to: 'Presentations', rate: report.totalShowRate.shows ? (report.totalPresentationRate.presentations / report.totalShowRate.shows) * 100 : 0, detail: `${report.totalPresentationRate.presentations}/${report.totalShowRate.shows}` },
    { from: 'Presentations', to: 'Closes', rate: report.closeRate, detail: `${report.closedCount}/${report.totalPresentationRate.presentations}` },
  ];

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {stages.map((s, i) => (
          <div key={s.label} className="flex items-center gap-3">
            <span className="text-xs font-semibold text-ink-600 w-28 shrink-0">{s.label}</span>
            <div className="flex-1 h-8 rounded-lg bg-ink-50 overflow-hidden">
              <div
                className="h-full rounded-lg transition-all duration-500 flex items-center justify-end pr-3"
                style={{ width: `${Math.max(2, (s.count / max) * 100)}%`, backgroundColor: s.color }}
              >
                <span className="text-xs font-bold text-white tabular-nums">{s.count}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-ink-100">
        {conversions.map((c) => (
          <div key={c.from} className="text-center p-3 rounded-lg bg-ink-50">
            <p className="text-[10px] uppercase tracking-wide text-ink-400 font-semibold">{c.from} → {c.to}</p>
            <p className="text-2xl font-bold text-ink-800 tabular-nums mt-1">{formatPercent(c.rate)}</p>
            <p className="text-[10px] text-ink-400 mt-0.5">{c.detail}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
