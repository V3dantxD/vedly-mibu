'use client';

import { useIsMounted } from '@/lib/useIsMounted';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { MonthlyDataPoint } from '@/types';
import { formatCurrency, formatCompactCurrency } from '@/lib/constants';

interface SpendingChartProps {
  data: MonthlyDataPoint[];
  onSelectMonth?: (month: string) => void;
  selectedMonth?: string;
}

export default function SpendingChart({ data, onSelectMonth, selectedMonth }: SpendingChartProps) {
  const mounted = useIsMounted();

  if (!data || data.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center">
        <p className="text-xs text-muted-foreground">no data yet</p>
      </div>
    );
  }

  const maxExpense = Math.max(...data.map(d => d.expense), 1);

  return (
    <div className="w-full flex flex-col justify-between min-w-0 space-y-3">
      {/* Chart Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-sm font-extrabold text-foreground tracking-tight">spending trends</h2>
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">monthly breakdown & history</p>
        </div>
        <div className="flex items-center gap-1.5 bg-secondary/50 px-2.5 py-1 rounded-full border border-border/40">
          <span className="w-2 h-2 rounded-full bg-[var(--chart-3)] animate-pulse" />
          <span className="text-[10px] font-bold text-foreground uppercase tracking-wider">Expenses</span>
        </div>
      </div>

      {/* Main Responsive Chart */}
      <div className="w-full min-w-0 h-[210px] pt-2">
        {!mounted ? (
          <div className="w-full h-full bg-secondary/30 rounded-2xl animate-pulse" />
        ) : (
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
            <defs>
              <linearGradient id="expenseGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.45} />
                <stop offset="40%" stopColor="var(--chart-3)" stopOpacity={0.18} />
                <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0.0} />
              </linearGradient>
            </defs>

            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.4} />

            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              dy={6}
              tick={({ x, y, payload }) => {
                const isSelected = selectedMonth?.toLowerCase() === payload.value.toLowerCase();
                return (
                  <g transform={`translate(${x},${y})`}>
                    <text
                      x={0}
                      y={0}
                      dy={10}
                      textAnchor="middle"
                      fill={isSelected ? 'var(--foreground)' : 'var(--muted-foreground)'}
                      fontSize={11}
                      fontWeight={isSelected ? 800 : 600}
                      className="cursor-pointer transition-colors"
                      onClick={() => onSelectMonth && onSelectMonth(payload.value)}
                    >
                      {payload.value}
                    </text>
                  </g>
                );
              }}
            />

            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 10, fill: 'var(--muted-foreground)', fontWeight: 500 }}
              tickFormatter={(val) => formatCompactCurrency(val)}
              width={46}
              domain={[0, Math.ceil(maxExpense * 1.15)]}
            />

            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const item = payload[0].payload;
                  return (
                    <div className="bg-card/95 backdrop-blur-md border border-border/80 p-3 rounded-2xl text-xs shadow-xl space-y-1.5 min-w-[140px] animate-scale-in">
                      <div className="flex items-center justify-between border-b border-border/40 pb-1">
                        <p className="font-bold text-muted-foreground tracking-wider uppercase text-[10px]">
                          {item.month}
                        </p>
                        <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded-full bg-[var(--chart-3)]/15 text-[var(--chart-3)]">
                          Total
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-4 font-extrabold text-foreground pt-0.5">
                        <span className="flex items-center gap-1.5 text-muted-foreground text-[11px]">
                          <span className="w-2 h-2 rounded-full bg-[var(--chart-3)]" />
                          Expense
                        </span>
                        <span className="tabular-nums text-sm">{formatCurrency(item.expense)}</span>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />

            <Area
              type="monotone"
              dataKey="expense"
              stroke="var(--chart-3)"
              strokeWidth={3}
              fill="url(#expenseGradient)"
              dot={{
                r: 4,
                fill: 'var(--background)',
                stroke: 'var(--chart-3)',
                strokeWidth: 2,
              }}
              activeDot={{
                r: 7,
                fill: 'var(--chart-3)',
                stroke: 'var(--background)',
                strokeWidth: 3,
                className: 'animate-pulse',
              }}
            />
          </AreaChart>
        </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}

