import { useId } from 'react';

interface AreaChartProps {
  data: { label: string; value: number }[];
  height?: number;
  color?: string;
  valueFormat?: (n: number) => string;
  className?: string;
}

export function AreaChart({
  data,
  height = 220,
  color = '#059669',
  valueFormat = (n) => String(n),
  className = '',
}: AreaChartProps) {
  const gradientId = useId();
  const width = 600;
  const padding = { top: 16, right: 12, bottom: 28, left: 36 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const values = data.map((d) => d.value);
  const maxVal = Math.max(1, ...values);
  const minVal = 0;
  const range = maxVal - minVal || 1;

  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW;

  const points = data.map((d, i) => ({
    x: padding.left + (data.length > 1 ? i * stepX : innerW / 2),
    y: padding.top + innerH - ((d.value - minVal) / range) * innerH,
    label: d.label,
    value: d.value,
  }));

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
    .join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${padding.top + innerH} L ${points[0].x} ${padding.top + innerH} Z`
      : '';

  const yTicks = 4;
  const yTickVals = Array.from({ length: yTicks + 1 }, (_, i) => (maxVal / yTicks) * i);

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" preserveAspectRatio="none">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Y grid lines */}
        {yTickVals.map((v, i) => {
          const y = padding.top + innerH - (v / range) * innerH;
          return (
            <g key={i}>
              <line
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
                strokeDasharray={i === 0 ? '0' : '3 3'}
              />
              <text
                x={padding.left - 6}
                y={y + 3}
                textAnchor="end"
                className="fill-ink-400"
                fontSize="9"
              >
                {valueFormat(v)}
              </text>
            </g>
          );
        })}

        {/* Area */}
        {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}

        {/* Line */}
        <path d={linePath} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />

        {/* Points + tooltips */}
        {points.map((p, i) => (
          <g key={i} className="group">
            <circle cx={p.x} cy={p.y} r="3.5" fill="white" stroke={color} strokeWidth="2" />
            <rect
              x={p.x - 18}
              y={p.y - 28}
              width="36"
              height="18"
              rx="4"
              fill="#0f172a"
              opacity="0"
              className="group-hover:opacity-100 transition-opacity"
            />
            <text
              x={p.x}
              y={p.y - 16}
              textAnchor="middle"
              fill="white"
              fontSize="9"
              fontWeight="600"
              opacity="0"
              className="group-hover:opacity-100 transition-opacity"
            >
              {valueFormat(p.value)}
            </text>
          </g>
        ))}

        {/* X labels */}
        {points.map((p, i) => {
          const showEvery = Math.max(1, Math.ceil(points.length / 8));
          if (i % showEvery !== 0 && i !== points.length - 1) return null;
          return (
            <text
              key={i}
              x={p.x}
              y={height - 8}
              textAnchor="middle"
              className="fill-ink-400"
              fontSize="9"
            >
              {p.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

interface BarChartProps {
  data: { label: string; value: number; color?: string }[];
  height?: number;
  valueFormat?: (n: number) => string;
  className?: string;
  horizontal?: boolean;
  color?: string;
}

export function BarChart({
  data,
  height = 220,
  valueFormat = (n) => String(n),
  className = '',
  horizontal = false,
  color,
}: BarChartProps) {
  const width = 600;
  const padding = { top: 16, right: 16, bottom: 28, left: horizontal ? 90 : 36 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  if (horizontal) {
    const barH = Math.min(28, innerH / Math.max(1, data.length) - 6);
    const totalH = padding.top + padding.bottom + data.length * (barH + 6);
    return (
      <div className={className}>
        <svg viewBox={`0 0 ${width} ${Math.max(totalH, 80)}`} className="w-full h-auto">
          {data.map((d, i) => {
            const y = padding.top + i * (barH + 6);
            const w = (d.value / maxVal) * innerW;
            const c = d.color || color || '#059669';
            return (
              <g key={i}>
                <text
                  x={padding.left - 8}
                  y={y + barH / 2 + 3}
                  textAnchor="end"
                  className="fill-ink-600"
                  fontSize="10"
                  fontWeight="600"
                >
                  {d.label}
                </text>
                <rect
                  x={padding.left}
                  y={y}
                  width={innerW}
                  height={barH}
                  rx="4"
                  fill="#f1f5f9"
                />
                <rect x={padding.left} y={y} width={Math.max(2, w)} height={barH} rx="4" fill={c} />
                <text
                  x={padding.left + w + 6}
                  y={y + barH / 2 + 3}
                  className="fill-ink-700"
                  fontSize="10"
                  fontWeight="600"
                >
                  {valueFormat(d.value)}
                </text>
              </g>
            );
          })}
          {data.length === 0 && (
            <text x={width / 2} y={40} textAnchor="middle" className="fill-ink-400" fontSize="11">
              No data
            </text>
          )}
        </svg>
      </div>
    );
  }

  const barW = (innerW / Math.max(1, data.length)) - 8;

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
        {(() => {
          const yTicks = 4;
          return Array.from({ length: yTicks + 1 }, (_, i) => {
            const v = (maxVal / yTicks) * i;
            const y = padding.top + innerH - (v / maxVal) * innerH;
            return (
              <g key={i}>
                <line
                  x1={padding.left}
                  x2={width - padding.right}
                  y1={y}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeWidth="1"
                  strokeDasharray={i === 0 ? '0' : '3 3'}
                />
                <text x={padding.left - 6} y={y + 3} textAnchor="end" className="fill-ink-400" fontSize="9">
                  {valueFormat(v)}
                </text>
              </g>
            );
          });
        })()}

        {data.map((d, i) => {
          const x = padding.left + i * (innerW / data.length) + 4;
          const h = (d.value / maxVal) * innerH;
          const y = padding.top + innerH - h;
          const c = d.color || color || '#059669';
          return (
            <g key={i} className="group">
              <rect x={x} y={y} width={Math.max(2, barW)} height={Math.max(0, h)} rx="4" fill={c} />
              <text
                x={x + barW / 2}
                y={height - 8}
                textAnchor="middle"
                className="fill-ink-400"
                fontSize="9"
              >
                {d.label}
              </text>
              <text
                x={x + barW / 2}
                y={y - 6}
                textAnchor="middle"
                className="fill-ink-700 opacity-0 group-hover:opacity-100 transition-opacity"
                fontSize="10"
                fontWeight="600"
              >
                {valueFormat(d.value)}
              </text>
            </g>
          );
        })}
        {data.length === 0 && (
          <text x={width / 2} y={height / 2} textAnchor="middle" className="fill-ink-400" fontSize="11">
            No data
          </text>
        )}
      </svg>
    </div>
  );
}

interface DonutChartProps {
  data: { label: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerValue?: string;
  className?: string;
}

export function DonutChart({
  data,
  size = 160,
  thickness = 22,
  centerLabel,
  centerValue,
  className = '',
}: DonutChartProps) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const radius = (size - thickness) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;

  let offset = 0;
  const segments = data.map((d, i) => {
    const fraction = total > 0 ? d.value / total : 0;
    const len = fraction * circumference;
    const seg = {
      color: d.color,
      dasharray: `${len} ${circumference - len}`,
      dashoffset: -offset,
      key: i,
    };
    offset += len;
    return seg;
  });

  return (
    <div className={`flex items-center gap-5 ${className}`}>
      <svg width={size} height={size} className="shrink-0 -rotate-90">
        <circle cx={center} cy={center} r={radius} fill="none" stroke="#f1f5f9" strokeWidth={thickness} />
        {total > 0 &&
          segments.map((s) => (
            <circle
              key={s.key}
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={s.color}
              strokeWidth={thickness}
              strokeDasharray={s.dasharray}
              strokeDashoffset={s.dashoffset}
              strokeLinecap="butt"
            />
          ))}
        {(centerLabel || centerValue) && (
          <g className="rotate-90" style={{ transformOrigin: 'center' }}>
            {centerValue && (
              <text x={center} y={center - 2} textAnchor="middle" className="fill-ink-800" fontSize="20" fontWeight="700">
                {centerValue}
              </text>
            )}
            {centerLabel && (
              <text x={center} y={center + 16} textAnchor="middle" className="fill-ink-400" fontSize="10" fontWeight="600">
                {centerLabel}
              </text>
            )}
          </g>
        )}
      </svg>
      <div className="flex flex-col gap-1.5 min-w-0">
        {data.map((d, i) => (
          <div key={i} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: d.color }} />
            <span className="text-ink-600 truncate">{d.label}</span>
            <span className="text-ink-400 ml-auto font-medium">
              {total > 0 ? Math.round((d.value / total) * 100) : 0}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  className?: string;
}

export function Sparkline({ data, width = 100, height = 30, color = '#059669', className = '' }: SparklineProps) {
  const max = Math.max(1, ...data);
  const min = Math.min(0, ...data);
  const range = max - min || 1;
  const stepX = data.length > 1 ? width / (data.length - 1) : width;

  const points = data.map((v, i) => ({
    x: i * stepX,
    y: height - ((v - min) / range) * height,
  }));

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = points.length > 0 ? `${linePath} L ${points[points.length - 1].x} ${height} L 0 ${height} Z` : '';
  const gradId = `spark-${color.replace('#', '')}`;

  return (
    <svg width={width} height={height} className={className} preserveAspectRatio="none">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
      <path d={linePath} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

interface MultiLineChartProps {
  data: { label: string; [key: string]: number | string }[];
  series: { key: string; color: string; label: string }[];
  height?: number;
  yMax?: number;
  valueFormat?: (n: number) => string;
  className?: string;
}

export function MultiLineChart({
  data,
  series,
  height = 240,
  yMax,
  valueFormat = (n) => n.toFixed(1),
  className = '',
}: MultiLineChartProps) {
  const width = 600;
  const padding = { top: 20, right: 16, bottom: 32, left: 36 };
  const innerW = width - padding.left - padding.right;
  const innerH = height - padding.top - padding.bottom;

  const allValues = data.flatMap((d) => series.map((s) => (d[s.key] as number) || 0));
  const maxVal = yMax ?? Math.max(10, ...allValues);

  const stepX = data.length > 1 ? innerW / (data.length - 1) : innerW;

  const getPoints = (key: string) =>
    data.map((d, i) => ({
      x: padding.left + (data.length > 1 ? i * stepX : innerW / 2),
      y: padding.top + innerH - (((d[key] as number) || 0) / maxVal) * innerH,
    }));

  const linePath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');

  const yTicks = 5;

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto" preserveAspectRatio="none">
        {Array.from({ length: yTicks + 1 }, (_, i) => {
          const v = (maxVal / yTicks) * i;
          const y = padding.top + innerH - (v / maxVal) * innerH;
          return (
            <g key={i}>
              <line
                x1={padding.left} x2={width - padding.right}
                y1={y} y2={y}
                stroke="#e2e8f0" strokeWidth="1"
                strokeDasharray={i === 0 ? '0' : '3 3'}
              />
              <text x={padding.left - 6} y={y + 3} textAnchor="end" className="fill-ink-400" fontSize="9">
                {valueFormat(v)}
              </text>
            </g>
          );
        })}

        {series.map((s) => {
          const pts = getPoints(s.key);
          return (
            <path
              key={s.key}
              d={linePath(pts)}
              fill="none"
              stroke={s.color}
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          );
        })}

        {series.map((s) => {
          const pts = getPoints(s.key);
          return pts.map((p, i) => (
            <circle key={`${s.key}-${i}`} cx={p.x} cy={p.y} r="3" fill="white" stroke={s.color} strokeWidth="2" />
          ));
        })}

        {data.map((d, i) => {
          const showEvery = Math.max(1, Math.ceil(data.length / 8));
          if (i % showEvery !== 0 && i !== data.length - 1) return null;
          const x = padding.left + (data.length > 1 ? i * stepX : innerW / 2);
          return (
            <text key={i} x={x} y={height - 8} textAnchor="middle" className="fill-ink-400" fontSize="9">
              {d.label}
            </text>
          );
        })}
      </svg>

      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 justify-center">
        {series.map((s) => (
          <div key={s.key} className="flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-sm shrink-0" style={{ backgroundColor: s.color }} />
            <span className="text-xs text-ink-500">{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
