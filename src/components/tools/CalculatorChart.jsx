import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatCompactINR, formatCurrencyINR } from '@/utils/calculators/currencyFormatter';

function DarkTooltip({ active, payload, labelFormatter }) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  const title = labelFormatter ? labelFormatter(entry) : entry.name || entry.payload?.name;
  const numeric = Number(entry.value);

  return (
    <div className="rounded-[var(--av-radius-sm)] border border-[var(--av-border-default)] bg-[#090b10]/95 px-3 py-2 text-xs shadow-[var(--av-shadow-md)] backdrop-blur-md">
      <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--av-text-muted)]">
        {title}
      </p>
      <p className="mt-1 font-mono text-sm font-semibold text-[var(--av-text-primary)]">
        {formatCurrencyINR(numeric, 0)}
      </p>
    </div>
  );
}

/**
 * Reusable Recharts visualization wrapper supporting 'donut' and 'bar' modes
 * styled in AutoVerse's dark obsidian + electric blue/violet palette.
 */
export function CalculatorChart({
  title,
  subtitle,
  type = 'donut',
  data = [],
  emptyMessage = 'Enter positive values to render breakdown chart.',
}) {
  const validData = data.filter((d) => Number(d.value) > 0);

  return (
    <div className="rounded-[var(--av-radius-md)] border border-[var(--av-border-subtle)] bg-[var(--av-bg-charcoal)] p-5">
      <div className="mb-4">
        <h3 className="font-display text-sm font-semibold uppercase tracking-[0.06em] text-[var(--av-text-primary)]">
          {title}
        </h3>
        {subtitle && (
          <p className="mt-0.5 text-xs text-[var(--av-text-muted)]">{subtitle}</p>
        )}
      </div>

      {validData.length === 0 ? (
        <div className="flex h-52 items-center justify-center rounded-[var(--av-radius-sm)] border border-dashed border-[var(--av-border-subtle)] bg-[var(--av-bg-primary)] p-4 text-center text-xs text-[var(--av-text-muted)]">
          {emptyMessage}
        </div>
      ) : type === 'donut' ? (
        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4">
          <div className="sm:col-span-6 h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={validData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius="58%"
                  outerRadius="86%"
                  paddingAngle={2}
                  stroke="#0e1118"
                  strokeWidth={2}
                >
                  {validData.map((item) => (
                    <Cell key={item.name} fill={item.color || '#2563eb'} />
                  ))}
                </Pie>
                <Tooltip content={<DarkTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <ul className="sm:col-span-6 space-y-2.5">
            {validData.map((item) => (
              <li
                key={item.name}
                className="flex items-center justify-between gap-2 text-xs"
              >
                <span className="inline-flex items-center gap-2 text-[var(--av-text-secondary)] min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-xs"
                    style={{ backgroundColor: item.color || '#2563eb' }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.name}</span>
                </span>
                <span className="font-mono text-[11px] font-medium text-[var(--av-text-primary)] shrink-0">
                  {formatCompactINR(item.value)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={validData}
              margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
            >
              <CartesianGrid
                stroke="rgba(255,255,255,0.06)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{ fill: '#a1abbe', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                axisLine={{ stroke: 'rgba(255,255,255,0.1)' }}
                tickLine={false}
              />
              <YAxis
                tickFormatter={(v) => formatCompactINR(v)}
                tick={{ fill: '#697489', fontSize: 10, fontFamily: 'JetBrains Mono' }}
                axisLine={false}
                tickLine={false}
                width={68}
              />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                content={<DarkTooltip />}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]} maxBarSize={54}>
                {validData.map((item) => (
                  <Cell key={item.name} fill={item.color || '#2563eb'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
