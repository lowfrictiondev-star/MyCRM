export type PeriodType = 'daily' | 'weekly' | 'monthly' | 'annually';

export const PERIOD_LABELS: Record<PeriodType, string> = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  annually: 'Annually',
};

export const PERIOD_OPTIONS = Object.entries(PERIOD_LABELS).map(([value, label]) => ({ value, label }));

// Parse a YYYY-MM-DD date string as a local date (not UTC).
export function parseDate(s: string | null): Date | null {
  if (!s) return null;
  const [y, m, d] = s.split('-').map(Number);
  if (!y || !m || !d) return null;
  if (y < 2000 || y > 2100) return null;
  return new Date(y, m - 1, d);
}

export function toDateString(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayString(): string {
  return toDateString(new Date());
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

// Start of week (Monday-based) containing `d`.
export function startOfWeek(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = r.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  r.setDate(r.getDate() + diff);
  return r;
}

export function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function startOfYear(d: Date): Date {
  return new Date(d.getFullYear(), 0, 1);
}

export function endOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function endOfYear(d: Date): Date {
  return new Date(d.getFullYear(), 11, 31, 23, 59, 59, 999);
}

export interface DateRange {
  start: Date;
  end: Date;
  label: string;
}

// Returns the date range for the given period anchor and type.
// `anchor` is the reference date (e.g. today, or a selected day/month).
export function periodRange(anchor: Date, type: PeriodType): DateRange {
  switch (type) {
    case 'daily':
      return {
        start: new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate()),
        end: new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate(), 23, 59, 59, 999),
        label: anchor.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }),
      };
    case 'weekly': {
      const start = startOfWeek(anchor);
      const end = addDays(start, 6);
      end.setHours(23, 59, 59, 999);
      return {
        start,
        end,
        label: `${start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`,
      };
    }
    case 'monthly':
      return {
        start: startOfMonth(anchor),
        end: endOfMonth(anchor),
        label: anchor.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      };
    case 'annually':
      return {
        start: startOfYear(anchor),
        end: endOfYear(anchor),
        label: String(anchor.getFullYear()),
      };
  }
}

// Navigate to the previous period anchor.
export function prevPeriod(anchor: Date, type: PeriodType): Date {
  switch (type) {
    case 'daily':
      return addDays(anchor, -1);
    case 'weekly':
      return addDays(anchor, -7);
    case 'monthly': {
      const d = new Date(anchor);
      d.setMonth(d.getMonth() - 1);
      return d;
    }
    case 'annually': {
      const d = new Date(anchor);
      d.setFullYear(d.getFullYear() - 1);
      return d;
    }
  }
}

export function nextPeriod(anchor: Date, type: PeriodType): Date {
  switch (type) {
    case 'daily':
      return addDays(anchor, 1);
    case 'weekly':
      return addDays(anchor, 7);
    case 'monthly': {
      const d = new Date(anchor);
      d.setMonth(d.getMonth() + 1);
      return d;
    }
    case 'annually': {
      const d = new Date(anchor);
      d.setFullYear(d.getFullYear() + 1);
      return d;
    }
  }
}

// Generate a list of sub-period anchors within the given period for trend charts.
// For daily: hourly not meaningful, instead shows last 7 days centered on anchor.
// For weekly: 7 days.
// For monthly: days of the month.
// For annually: 12 months.
export function trendBuckets(anchor: Date, type: PeriodType): { label: string; date: Date }[] {
  switch (type) {
    case 'daily': {
      // last 7 days
      const out: { label: string; date: Date }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = addDays(anchor, -i);
        out.push({ label: d.toLocaleDateString('en-US', { weekday: 'short' }), date: d });
      }
      return out;
    }
    case 'weekly': {
      const start = startOfWeek(anchor);
      const out: { label: string; date: Date }[] = [];
      for (let i = 0; i < 7; i++) {
        const d = addDays(start, i);
        out.push({
          label: d.toLocaleDateString('en-US', { weekday: 'short' }),
          date: d,
        });
      }
      return out;
    }
    case 'monthly': {
      const days = endOfMonth(anchor).getDate();
      const out: { label: string; date: Date }[] = [];
      for (let i = 1; i <= days; i++) {
        const d = new Date(anchor.getFullYear(), anchor.getMonth(), i);
        out.push({ label: String(i), date: d });
      }
      return out;
    }
    case 'annually': {
      const out: { label: string; date: Date }[] = [];
      for (let i = 0; i < 12; i++) {
        const d = new Date(anchor.getFullYear(), i, 1);
        out.push({
          label: d.toLocaleDateString('en-US', { month: 'short' }),
          date: d,
        });
      }
      return out;
    }
  }
}

// Whether a given date falls within the range [start, end] inclusive.
export function inRange(d: Date, range: DateRange): boolean {
  return d >= range.start && d <= range.end;
}

export function formatCurrency(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(n || 0);
}

export function formatCurrencyDetailed(n: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n || 0);
}

export function formatPercent(n: number, digits = 1): string {
  return `${(n || 0).toFixed(digits)}%`;
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-US').format(n || 0);
}
