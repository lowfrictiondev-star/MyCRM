import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { PeriodType, PERIOD_OPTIONS, periodRange, prevPeriod, nextPeriod } from '../lib/date';
import { Button } from './ui/Button';

interface PeriodSelectorProps {
  period: PeriodType;
  anchor: Date;
  onChange: (period: PeriodType, anchor: Date) => void;
}

export function PeriodSelector({ period, anchor, onChange }: PeriodSelectorProps) {
  const range = periodRange(anchor, period);
  const now = new Date();
  const isCurrentPeriod = (() => {
    const r = periodRange(now, period);
    return anchor >= r.start && anchor <= r.end;
  })();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-1 bg-white border border-ink-200 rounded-xl p-1">
        {PERIOD_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value as PeriodType, anchor)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              period === opt.value
                ? 'bg-primary-600 text-white shadow-sm'
                : 'text-ink-500 hover:bg-ink-100'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5 bg-white border border-ink-200 rounded-xl p-1">
        <button
          onClick={() => onChange(period, prevPeriod(anchor, period))}
          className="p-1.5 rounded-lg text-ink-500 hover:bg-ink-100 transition-colors"
          aria-label="Previous period"
        >
          <ChevronLeft size={16} />
        </button>
        <div className="flex items-center gap-1.5 px-2 min-w-[180px] justify-center">
          <Calendar size={14} className="text-ink-400" />
          <span className="text-sm font-semibold text-ink-700 whitespace-nowrap">{range.label}</span>
        </div>
        <button
          onClick={() => onChange(period, nextPeriod(anchor, period))}
          disabled={isCurrentPeriod}
          className="p-1.5 rounded-lg text-ink-500 hover:bg-ink-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="Next period"
        >
          <ChevronRight size={16} />
        </button>
      </div>

      {!isCurrentPeriod && (
        <Button variant="ghost" size="sm" onClick={() => onChange(period, new Date())}>
          Today
        </Button>
      )}
    </div>
  );
}
