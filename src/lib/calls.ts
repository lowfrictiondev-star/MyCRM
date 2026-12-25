import { CallRecording } from './types';
import { DateRange, PeriodType, inRange, parseDate, trendBuckets, periodRange } from './date';

export interface CallTrendPoint {
  label: string;
  overall: number;
  rapport: number;
  discovery: number;
  objections: number;
  closing: number;
  count: number;
}

export interface CallReport {
  totalCalls: number;
  avgOverall: number;
  avgRapport: number;
  avgDiscovery: number;
  avgObjections: number;
  avgClosing: number;
  topObjections: { text: string; count: number }[];
}

function avg(values: number[]): number {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function readyCalls(recordings: CallRecording[], range: DateRange): CallRecording[] {
  return recordings.filter((r) => {
    if (r.status !== 'ready' || !r.analysis) return false;
    const d = parseDate(r.recorded_at);
    return d !== null && inRange(d, range);
  });
}

export function computeCallReport(recordings: CallRecording[], range: DateRange): CallReport {
  const calls = readyCalls(recordings, range);

  const objectionCounts = new Map<string, number>();
  for (const c of calls) {
    for (const obj of c.analysis!.top_objections) {
      const key = obj.trim().toLowerCase();
      objectionCounts.set(key, (objectionCounts.get(key) ?? 0) + 1);
    }
  }
  const topObjections = Array.from(objectionCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([text, count]) => ({ text, count }));

  return {
    totalCalls: calls.length,
    avgOverall: avg(calls.map((c) => c.analysis!.overall_score)),
    avgRapport: avg(calls.map((c) => c.analysis!.rapport_score)),
    avgDiscovery: avg(calls.map((c) => c.analysis!.discovery_score)),
    avgObjections: avg(calls.map((c) => c.analysis!.objections_score)),
    avgClosing: avg(calls.map((c) => c.analysis!.closing_score)),
    topObjections,
  };
}

export function computeCallTrend(
  recordings: CallRecording[],
  anchor: Date,
  period: PeriodType
): CallTrendPoint[] {
  const buckets = trendBuckets(anchor, period);
  const innerPeriod: PeriodType = period === 'annually' ? 'monthly' : 'daily';

  return buckets.map((bucket) => {
    const range = periodRange(bucket.date, innerPeriod);
    const calls = readyCalls(recordings, range);
    return {
      label: bucket.label,
      overall: avg(calls.map((c) => c.analysis!.overall_score)),
      rapport: avg(calls.map((c) => c.analysis!.rapport_score)),
      discovery: avg(calls.map((c) => c.analysis!.discovery_score)),
      objections: avg(calls.map((c) => c.analysis!.objections_score)),
      closing: avg(calls.map((c) => c.analysis!.closing_score)),
      count: calls.length,
    };
  });
}

export function scoreColor(score: number): string {
  if (score >= 7.5) return '#16a34a';
  if (score >= 5) return '#d97706';
  return '#dc2626';
}

export function scoreTone(score: number): string {
  if (score >= 7.5) return 'success';
  if (score >= 5) return 'warning';
  return 'error';
}

export function formatDuration(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
