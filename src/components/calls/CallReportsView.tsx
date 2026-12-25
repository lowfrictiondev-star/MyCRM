import { useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, Phone, Target, BarChart3, AlertTriangle } from 'lucide-react';
import { CallRecording } from '../../lib/types';
import { PeriodType, periodRange } from '../../lib/date';
import { previousPeriodRange } from '../../lib/reports';
import {
  computeCallReport,
  computeCallTrend,
  scoreColor,
} from '../../lib/calls';
import { PeriodSelector } from '../PeriodSelector';
import { Card, CardHeader, CardBody, EmptyState, Skeleton } from '../ui';
import { MultiLineChart, BarChart } from '../charts/Charts';

interface CallReportsViewProps {
  recordings: CallRecording[];
  loading: boolean;
}

const CATEGORY_SERIES = [
  { key: 'overall', color: '#0f172a', label: 'Overall' },
  { key: 'rapport', color: '#059669', label: 'Rapport' },
  { key: 'discovery', color: '#3b82f6', label: 'Discovery' },
  { key: 'objections', color: '#f97316', label: 'Objections' },
  { key: 'closing', color: '#eab308', label: 'Closing' },
];

function ScoreCard({
  label,
  score,
  prevScore,
}: {
  label: string;
  score: number;
  prevScore: number;
}) {
  const delta = prevScore === 0 ? 0 : score - prevScore;
  const hasData = score > 0;

  return (
    <div className="card p-4">
      <p className="text-xs text-ink-500 font-medium mb-2">{label}</p>
      {hasData ? (
        <>
          <p
            className="text-3xl font-black tabular-nums"
            style={{ color: scoreColor(score) }}
          >
            {score.toFixed(1)}
          </p>
          <div className="flex items-center gap-1 mt-1">
            {delta !== 0 && (
              <span
                className={`inline-flex items-center gap-0.5 text-[10px] font-bold ${
                  delta >= 0 ? 'text-success-600' : 'text-error-600'
                }`}
              >
                {delta >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
                {Math.abs(delta).toFixed(1)} vs prev
              </span>
            )}
            {delta === 0 && prevScore > 0 && (
              <span className="text-[10px] text-ink-400 font-medium">No change</span>
            )}
          </div>
        </>
      ) : (
        <p className="text-2xl font-black text-ink-300">—</p>
      )}
    </div>
  );
}

export function CallReportsView({ recordings, loading }: CallReportsViewProps) {
  const [period, setPeriod] = useState<PeriodType>('monthly');
  const [anchor, setAnchor] = useState<Date>(new Date());

  const range = useMemo(() => periodRange(anchor, period), [anchor, period]);
  const prevRange = useMemo(() => previousPeriodRange(anchor, period), [anchor, period]);

  const report = useMemo(() => computeCallReport(recordings, range), [recordings, range]);
  const prevReport = useMemo(() => computeCallReport(recordings, prevRange), [recordings, prevRange]);
  const trend = useMemo(() => computeCallTrend(recordings, anchor, period), [recordings, anchor, period]);

  const hasData = report.totalCalls > 0;

  const trendData = trend.map((t) => ({
    label: t.label,
    overall: t.overall,
    rapport: t.rapport,
    discovery: t.discovery,
    objections: t.objections,
    closing: t.closing,
  }));

  const categoryBarData = [
    { label: 'Rapport', value: report.avgRapport, color: '#059669' },
    { label: 'Discovery', value: report.avgDiscovery, color: '#3b82f6' },
    { label: 'Objections', value: report.avgObjections, color: '#f97316' },
    { label: 'Closing', value: report.avgClosing, color: '#eab308' },
  ];

  const objectionBarData = report.topObjections.slice(0, 8).map((o) => ({
    label: o.text.length > 40 ? o.text.slice(0, 37) + '…' : o.text,
    value: o.count,
    color: '#dc2626',
  }));

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-800 tracking-tight">Call Reports</h1>
          <p className="text-sm text-ink-500 mt-1">Track how your coaching scores change over time</p>
        </div>
        <PeriodSelector
          period={period}
          anchor={anchor}
          onChange={(p, a) => { setPeriod(p); setAnchor(a); }}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Card key={i}><CardBody><Skeleton className="h-20" /></CardBody></Card>
          ))}
        </div>
      ) : !hasData ? (
        <Card>
          <EmptyState
            icon={<BarChart3 size={28} />}
            title="No analyzed calls in this period"
            description="Upload call recordings and wait for analysis to complete, or select a wider date range."
          />
        </Card>
      ) : (
        <>
          {/* Score cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            <ScoreCard label="Overall" score={report.avgOverall} prevScore={prevReport.avgOverall} />
            <ScoreCard label="Rapport" score={report.avgRapport} prevScore={prevReport.avgRapport} />
            <ScoreCard label="Discovery" score={report.avgDiscovery} prevScore={prevReport.avgDiscovery} />
            <ScoreCard label="Objections" score={report.avgObjections} prevScore={prevReport.avgObjections} />
            <ScoreCard label="Closing" score={report.avgClosing} prevScore={prevReport.avgClosing} />
          </div>

          {/* Calls count card */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card className="p-4">
              <p className="text-xs text-ink-500 font-medium">Calls Analyzed</p>
              <p className="text-3xl font-black text-ink-800 tabular-nums mt-1">{report.totalCalls}</p>
              {prevReport.totalCalls > 0 && (
                <p className="text-[10px] text-ink-400 mt-1">vs {prevReport.totalCalls} previous period</p>
              )}
            </Card>
          </div>

          {/* Score trends over time */}
          <Card>
            <CardHeader
              title="Score Trends Over Time"
              subtitle="Average coaching scores per time bucket"
              icon={<TrendingUp size={18} className="text-primary-600" />}
            />
            <CardBody>
              <MultiLineChart
                data={trendData}
                series={CATEGORY_SERIES}
                height={260}
                yMax={10}
                valueFormat={(n) => n.toFixed(1)}
              />
            </CardBody>
          </Card>

          {/* Category averages */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <Card>
              <CardHeader
                title="Category Averages"
                subtitle="Average score per skill category this period"
                icon={<Target size={18} className="text-primary-600" />}
              />
              <CardBody>
                <BarChart
                  data={categoryBarData}
                  height={200}
                  valueFormat={(n) => n.toFixed(1)}
                />
              </CardBody>
            </Card>

            {/* Top objections */}
            {objectionBarData.length > 0 ? (
              <Card>
                <CardHeader
                  title="Most Common Objections"
                  subtitle="Aggregated across all analyzed calls"
                  icon={<AlertTriangle size={18} className="text-error-600" />}
                />
                <CardBody>
                  <BarChart
                    data={objectionBarData}
                    horizontal
                    height={Math.max(160, objectionBarData.length * 36 + 40)}
                    valueFormat={(n) => String(Math.round(n))}
                    color="#dc2626"
                  />
                </CardBody>
              </Card>
            ) : (
              <Card>
                <CardHeader
                  title="Most Common Objections"
                  subtitle="Aggregated across all analyzed calls"
                  icon={<AlertTriangle size={18} className="text-error-600" />}
                />
                <CardBody>
                  <EmptyState
                    title="No objections recorded"
                    description="No objections were raised in the analyzed calls for this period."
                  />
                </CardBody>
              </Card>
            )}
          </div>

          {/* Period summary table */}
          <Card>
            <CardHeader
              title="Period Summary"
              subtitle="Raw averages behind the metrics above"
              icon={<Phone size={18} className="text-ink-500" />}
            />
            <CardBody className="px-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs uppercase tracking-wide text-ink-500 border-y border-ink-100">
                      <th className="text-left font-semibold px-5 py-2.5">Category</th>
                      <th className="text-right font-semibold px-5 py-2.5">This Period</th>
                      <th className="text-right font-semibold px-5 py-2.5">Previous</th>
                      <th className="text-right font-semibold px-5 py-2.5">Change</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-100">
                    {[
                      { label: 'Overall', curr: report.avgOverall, prev: prevReport.avgOverall },
                      { label: 'Rapport Building', curr: report.avgRapport, prev: prevReport.avgRapport },
                      { label: 'Needs Discovery', curr: report.avgDiscovery, prev: prevReport.avgDiscovery },
                      { label: 'Objection Handling', curr: report.avgObjections, prev: prevReport.avgObjections },
                      { label: 'Closing Technique', curr: report.avgClosing, prev: prevReport.avgClosing },
                    ].map(({ label, curr, prev }) => {
                      const delta = curr - prev;
                      return (
                        <tr key={label}>
                          <td className="px-5 py-2.5 font-semibold text-ink-700">{label}</td>
                          <td
                            className="px-5 py-2.5 text-right tabular-nums font-bold"
                            style={{ color: curr > 0 ? scoreColor(curr) : undefined }}
                          >
                            {curr > 0 ? curr.toFixed(1) : '—'}
                          </td>
                          <td className="px-5 py-2.5 text-right tabular-nums text-ink-500">
                            {prev > 0 ? prev.toFixed(1) : '—'}
                          </td>
                          <td
                            className={`px-5 py-2.5 text-right tabular-nums font-semibold ${
                              delta === 0 || prev === 0
                                ? 'text-ink-400'
                                : delta > 0
                                ? 'text-success-600'
                                : 'text-error-600'
                            }`}
                          >
                            {prev === 0 || curr === 0
                              ? '—'
                              : delta === 0
                              ? '0.0'
                              : `${delta > 0 ? '+' : ''}${delta.toFixed(1)}`}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="bg-primary-50/40 font-bold">
                      <td className="px-5 py-3 text-ink-800">Calls Analyzed</td>
                      <td className="px-5 py-3 text-right tabular-nums text-ink-800">{report.totalCalls}</td>
                      <td className="px-5 py-3 text-right tabular-nums text-ink-500">{prevReport.totalCalls}</td>
                      <td className="px-5 py-3 text-right text-ink-600">
                        {report.totalCalls - prevReport.totalCalls > 0
                          ? `+${report.totalCalls - prevReport.totalCalls}`
                          : report.totalCalls - prevReport.totalCalls}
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
