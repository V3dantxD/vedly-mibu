'use client';

import { useState, useMemo } from 'react';
import { useIsMounted } from '@/lib/useIsMounted';
import { motion, AnimatePresence } from 'framer-motion';
import {
  formatCurrency,
  formatCompactCurrency,
  CATEGORIES,
  PAYMENT_METHODS,
  getCategoryColor,
} from '@/lib/constants';
import { CategoryIcon, PaymentMethodIcon } from '@/components/ui/Icons';
import {
  PieChart, Pie, Cell, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip,
  AreaChart, Area, CartesianGrid,
} from 'recharts';
import type { ITransaction } from '@/types';
import {
  format, subMonths, startOfMonth, endOfMonth, getDay,
} from 'date-fns';
import DailyCalendar, { DateRange } from '@/components/dashboard/DailyCalendar';
import {
  Calendar, X, BarChart3,
  TrendingUp, Zap, Activity, Hash,
  ArrowUpRight, ArrowDownRight,
} from 'lucide-react';

// chart-1 through chart-8 are defined in globals.css @theme; SVG and inline
// styles both resolve CSS variables at paint time in modern browsers.
const CHART_COLORS = [
  'var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)',
  'var(--chart-5)', 'var(--chart-6)', 'var(--chart-7)', 'var(--chart-8)',
];

const DOW_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface MonthlyDatum { month: string; expense: number; }
interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: MonthlyDatum }>;
}

/** Full-precision tooltip — users hover deliberately to see exact values. */
const CustomTooltip = ({ active, payload }: ChartTooltipProps) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-card border border-border/80 p-3 rounded-2xl text-[11px] shadow-lg space-y-1.5 min-w-[130px]">
        <p className="font-bold text-muted-foreground tracking-wider uppercase text-[9px]">{data.month}</p>
        <div className="flex items-center justify-between gap-4 font-semibold text-foreground">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-foreground" />Expense
          </span>
          <span>{formatCurrency(data.expense)}</span>
        </div>
      </div>
    );
  }
  return null;
};

/** Compact Y-axis ticks so they don't overlap or overflow. */
const yAxisFormatter = (value: number) => formatCompactCurrency(value);

export interface AnalyticsClientProps {
  /** Full expense list prefetched by the RSC page. Filtering is done in-memory. */
  initialExpenses: ITransaction[];
}

export default function AnalyticsClient({ initialExpenses }: AnalyticsClientProps) {
  const expenses = initialExpenses;
  const [dateRange, setDateRange] = useState<DateRange>({ from: null, to: null });
  const [showCalendar, setShowCalendar] = useState(false);
  const mounted = useIsMounted();

  /* ── Filtered dataset ──────────────────────────────────────────── */
  const filteredExpenses = useMemo(() => expenses.filter(e => {
    if (!dateRange.from) return true;
    const d = new Date(e.date);
    const from = new Date(dateRange.from); from.setHours(0, 0, 0, 0);
    const to = dateRange.to ? new Date(dateRange.to) : new Date(dateRange.from);
    to.setHours(23, 59, 59, 999);
    return d >= from && d <= to;
  }), [expenses, dateRange]);

  const hasDateFilter = !!(dateRange.from || dateRange.to);

  /* ── Summary stats ─────────────────────────────────────────────── */
  const totalExpense = filteredExpenses.reduce((s, e) => s + e.amount, 0);
  const txCount      = filteredExpenses.length;

  const avgDailySpend = (() => {
    if (!filteredExpenses.length) return 0;
    const dates = new Set(filteredExpenses.map(e => format(new Date(e.date), 'yyyy-MM-dd')));
    return totalExpense / dates.size;
  })();

  const topExpense = filteredExpenses.reduce<ITransaction | null>(
    (max, e) => (!max || e.amount > max.amount ? e : max), null,
  );

  /* ── Month-over-month (always from unfiltered data) ────────────── */
  const currentMonthStart = startOfMonth(new Date());
  const currentMonthEnd   = endOfMonth(new Date());
  const prevMonthStart    = startOfMonth(subMonths(new Date(), 1));
  const prevMonthEnd      = endOfMonth(subMonths(new Date(), 1));

  const currentMonthTotal = expenses
    .filter(e => { const d = new Date(e.date); return d >= currentMonthStart && d <= currentMonthEnd; })
    .reduce((s, e) => s + e.amount, 0);

  const prevMonthTotal = expenses
    .filter(e => { const d = new Date(e.date); return d >= prevMonthStart && d <= prevMonthEnd; })
    .reduce((s, e) => s + e.amount, 0);

  const momChange = prevMonthTotal > 0 ? ((currentMonthTotal - prevMonthTotal) / prevMonthTotal) * 100 : 0;
  const momUp     = momChange > 0;

  /* ── Category breakdown ────────────────────────────────────────── */
  const categoryData = CATEGORIES.map(cat => {
    const total = filteredExpenses
      .filter(e => e.category === cat.id)
      .reduce((sum, e) => sum + e.amount, 0);
    return { id: cat.id, name: cat.name, value: total, color: cat.color };
  }).filter(c => c.value > 0).sort((a, b) => b.value - a.value);

  /* ── Monthly trend / Dynamic Calendar-synced trend ────────────── */
  const monthlyData: MonthlyDatum[] = useMemo(() => {
    if (hasDateFilter && filteredExpenses.length > 0) {
      const dayMap: Record<string, number> = {};
      filteredExpenses.forEach(e => {
        const dayKey = format(new Date(e.date), 'MMM d');
        dayMap[dayKey] = (dayMap[dayKey] || 0) + e.amount;
      });
      return Object.entries(dayMap).map(([month, expense]) => ({ month, expense }));
    }
    const list: MonthlyDatum[] = [];
    for (let i = 5; i >= 0; i--) {
      const d     = subMonths(new Date(), i);
      const start = startOfMonth(d);
      const end   = endOfMonth(d);
      const month = expenses.filter(e => { const date = new Date(e.date); return date >= start && date <= end; });
      list.push({ month: format(d, 'MMM'), expense: month.reduce((s, e) => s + e.amount, 0) });
    }
    return list;
  }, [hasDateFilter, filteredExpenses, expenses]);

  /* ── Day-of-week heatmap ───────────────────────────────────────── */
  const dowTotals = Array(7).fill(0) as number[];
  filteredExpenses.forEach(e => { dowTotals[getDay(new Date(e.date))] += e.amount; });
  const maxDow  = Math.max(...dowTotals, 1);
  const dowData = DOW_LABELS.map((label, i) => ({
    label,
    total: dowTotals[i],
    pct: (dowTotals[i] / maxDow) * 100,
  }));
  const busiest = [...dowData].sort((a, b) => b.total - a.total)[0];

  /* ── Merchants ─────────────────────────────────────────────────── */
  const merchantMap: Record<string, number> = {};
  filteredExpenses.filter(e => e.merchant).forEach(e => {
    merchantMap[e.merchant!] = (merchantMap[e.merchant!] || 0) + e.amount;
  });
  const topMerchants = Object.entries(merchantMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

  /* ── People paid ───────────────────────────────────────────────── */
  const personMap: Record<string, number> = {};
  filteredExpenses.filter(e => e.paidTo).forEach(e => {
    personMap[e.paidTo!] = (personMap[e.paidTo!] || 0) + e.amount;
  });
  const topPersons = Object.entries(personMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

  /* ── Payment methods ───────────────────────────────────────────── */
  const paymentMap: Record<string, number> = {};
  filteredExpenses.forEach(e => { paymentMap[e.paymentMethod] = (paymentMap[e.paymentMethod] || 0) + e.amount; });
  const paymentData = Object.entries(paymentMap)
    .map(([id, value]) => ({ id, name: PAYMENT_METHODS.find(p => p.id === id)?.name || id, value }))
    .sort((a, b) => b.value - a.value);

  const rangeLabel = dateRange.from && dateRange.to
    ? `${format(dateRange.from, 'MMM d')} → ${format(dateRange.to, 'MMM d, yyyy')}`
    : dateRange.from ? format(dateRange.from, 'MMM d, yyyy') : null;

  /* ── Render ────────────────────────────────────────────────────── */
  return (
    <div className="page-content pb-10 space-y-6">

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold">analytics</h1>
          <p className="text-xs text-muted-foreground mt-0.5">{rangeLabel ?? 'your financial overview'}</p>
        </div>
        <div className="flex items-center gap-2">
          {hasDateFilter && (
            <button
              onClick={() => setDateRange({ from: null, to: null })}
              className="h-8 px-3 rounded-full bg-foreground text-background text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <X size={11} /> Clear
            </button>
          )}
          <button
            onClick={() => setShowCalendar(v => !v)}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer border ${
              showCalendar || hasDateFilter
                ? 'bg-foreground text-background border-transparent'
                : 'bg-secondary border-border/40 hover:bg-muted'
            }`}
            aria-label="Toggle date filter"
          >
            <Calendar size={16} />
          </button>
        </div>
      </motion.div>

      <AnimatePresence>
        {showCalendar && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <DailyCalendar dateRange={dateRange} onRangeChange={setDateRange} />
          </motion.div>
        )}
      </AnimatePresence>

      {filteredExpenses.length === 0 ? (
        <div className="text-center py-20">
          <div className="flex justify-center mb-4">
            <BarChart3 size={48} className="text-muted-foreground/30" aria-hidden="true" />
          </div>
          <p className="text-base font-semibold text-foreground mb-1">
            no data {hasDateFilter ? 'for this period' : 'yet'}
          </p>
          <p className="text-sm text-muted-foreground">
            {hasDateFilter ? 'try a different date range' : 'add some expenses to see analytics'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

          {/* ── Left column ──────────────────────────────────────── */}
          <div className="lg:col-span-3 space-y-6">

            {/* Summary stat cards */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="grid grid-cols-2 sm:grid-cols-4 gap-3"
            >
              {[
                {
                  label: 'total spent',
                  value: formatCompactCurrency(totalExpense),
                  full: formatCurrency(totalExpense),
                  icon: <Activity size={14} />,
                  sub: `${txCount} transactions`,
                },
                {
                  label: 'avg / day',
                  value: formatCompactCurrency(avgDailySpend),
                  full: formatCurrency(avgDailySpend),
                  icon: <Zap size={14} />,
                  sub: 'daily average',
                },
                {
                  label: 'largest',
                  value: formatCompactCurrency(topExpense?.amount ?? 0),
                  full: formatCurrency(topExpense?.amount ?? 0),
                  icon: <TrendingUp size={14} />,
                  sub: topExpense?.title ?? '—',
                },
                {
                  label: 'count',
                  value: String(txCount),
                  full: `${txCount} total`,
                  icon: <Hash size={14} />,
                  sub: 'expenses recorded',
                },
              ].map(({ label, value, sub, icon }) => (
                <div key={label} className="stat-card group">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">{label}</p>
                    <span className="text-muted-foreground/50 group-hover:text-foreground transition-colors">{icon}</span>
                  </div>
                  <p className="text-lg font-extrabold tabular-nums leading-none mb-1">{value}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{sub}</p>
                </div>
              ))}
            </motion.div>

            {/* Month-over-Month + Top Expense */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.08 }}
              className="grid grid-cols-2 gap-3"
            >
              {/* MoM */}
              <div className="glass-card p-4 rounded-2xl flex flex-col justify-between gap-3 min-h-[110px]">
                <div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-1.5">
                    month vs last
                  </p>
                  <div className={`flex items-center gap-1.5 ${momUp ? 'text-danger' : 'text-success'}`}>
                    {momUp
                      ? <ArrowUpRight size={16} />
                      : <ArrowDownRight size={16} />
                    }
                    <span className="text-xl font-extrabold tabular-nums">
                      {prevMonthTotal > 0 ? `${Math.abs(momChange).toFixed(1)}%` : '—'}
                    </span>
                  </div>
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs tabular-nums font-semibold">
                    {formatCompactCurrency(currentMonthTotal)}{' '}
                    <span className="text-muted-foreground font-normal">this month</span>
                  </p>
                  <p className="text-[10px] tabular-nums text-muted-foreground">
                    {formatCompactCurrency(prevMonthTotal)} last month
                  </p>
                </div>
              </div>

              {/* Top Expense */}
              {topExpense ? (
                <div className="glass-card p-4 rounded-2xl flex flex-col justify-between gap-3 min-h-[110px]">
                  <p className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">top expense</p>
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-8 h-8 rounded-xl bg-secondary flex items-center justify-center shrink-0">
                      <CategoryIcon id={topExpense.category} className="w-4 h-4 text-foreground" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold truncate">{topExpense.title}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {format(new Date(topExpense.date), 'MMM d')}
                      </p>
                    </div>
                  </div>
                  <p className="text-lg font-extrabold tabular-nums text-danger-foreground">
                    {formatCompactCurrency(topExpense.amount)}
                  </p>
                </div>
              ) : (
                <div className="glass-card p-4 rounded-2xl min-h-[110px]" />
              )}
            </motion.div>

            {/* Monthly Bar Chart */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="glass-card p-6 rounded-3xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-extrabold tracking-tight">monthly spending</h2>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">last 6 months · all data</p>
                </div>
                <div className="flex items-center gap-1.5 bg-secondary/60 px-2.5 py-1 rounded-full text-[10px] font-bold text-muted-foreground border border-border/40">
                  <span className="w-2 h-2 rounded-full bg-primary" />
                  Bar View
                </div>
              </div>
              {!mounted ? (
                <div className="w-full h-[230px] bg-secondary/30 rounded-2xl animate-pulse" />
              ) : (
                <ResponsiveContainer width="100%" height={230} minWidth={0}>
                  <BarChart data={monthlyData} barSize={28} barGap={6} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
                    <defs>
                      <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="var(--primary)" stopOpacity={1} />
                        <stop offset="100%" stopColor="var(--chart-4)" stopOpacity={0.7} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.35} />
                    <XAxis
                      dataKey="month"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: 'var(--muted-foreground)', fontWeight: 600 }}
                      dy={5}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 10, fill: 'var(--muted-foreground)', fontWeight: 500 }}
                      tickFormatter={yAxisFormatter}
                      width={54}
                    />
                    <Tooltip content={<CustomTooltip />} cursor={{ fill: 'var(--secondary)', radius: 8 }} />
                    <Bar dataKey="expense" fill="url(#barGradient)" radius={[8, 8, 2, 2]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </motion.div>

            {/* Spending Trend Line Chart */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="glass-card p-6 rounded-3xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-extrabold tracking-tight">spending trend</h2>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-semibold">last 6 months curve</p>
                </div>
                <div className="flex items-center gap-1.5 bg-secondary/60 px-2.5 py-1 rounded-full text-[10px] font-bold text-muted-foreground border border-border/40">
                  <span className="w-2 h-2 rounded-full bg-[var(--chart-3)]" />
                  Area View
                </div>
              </div>
              {!mounted ? (
                <div className="w-full h-[230px] bg-secondary/30 rounded-2xl animate-pulse" />
              ) : (
                <ResponsiveContainer width="100%" height={230} minWidth={0}>
                <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: -10, bottom: 5 }}>
                  <defs>
                    <linearGradient id="trendAreaGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="var(--chart-3)" stopOpacity={0.4} />
                      <stop offset="50%" stopColor="var(--chart-3)" stopOpacity={0.15} />
                      <stop offset="100%" stopColor="var(--chart-3)" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.35} />
                  <XAxis
                    dataKey="month"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: 'var(--muted-foreground)', fontWeight: 600 }}
                    dy={5}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 10, fill: 'var(--muted-foreground)', fontWeight: 500 }}
                    tickFormatter={yAxisFormatter}
                    width={54}
                  />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="expense"
                    stroke="var(--chart-3)"
                    strokeWidth={3}
                    fill="url(#trendAreaGradient)"
                    dot={{ r: 4, fill: 'var(--background)', stroke: 'var(--chart-3)', strokeWidth: 2 }}
                    activeDot={{ r: 7, fill: 'var(--chart-3)', stroke: 'var(--background)', strokeWidth: 3 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
              )}
            </motion.div>

            {/* Day-of-Week Heatmap */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="glass-card p-6 rounded-3xl"
            >
              <div className="flex items-start justify-between mb-5">
                <div>
                  <h2 className="text-sm font-bold mb-1">spending by day</h2>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-wider">which days you spend most</p>
                </div>
                {busiest.total > 0 && (
                  <div className="text-right">
                    <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-bold">busiest</p>
                    <p className="text-xs font-extrabold">{busiest.label}</p>
                  </div>
                )}
              </div>
              <div className="space-y-2.5">
                {dowData.map(({ label, total, pct }) => (
                  <div key={label} className="flex items-center gap-3">
                    <span className="text-[10px] font-bold text-muted-foreground w-7 shrink-0">{label}</span>
                    <div className="flex-1 h-4 bg-secondary/60 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.7, ease: 'easeOut' }}
                        className="h-full rounded-full bg-foreground"
                        style={{ opacity: pct > 0 ? 0.3 + (pct / 100) * 0.7 : 0 }}
                      />
                    </div>
                    <span className="text-[10px] font-bold tabular-nums text-muted-foreground w-14 text-right shrink-0">
                      {total > 0 ? formatCompactCurrency(total) : '—'}
                    </span>
                  </div>
                ))}
              </div>
            </motion.div>

            {/* Top Merchants */}
            {topMerchants.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 }}
                className="glass-card p-6 rounded-3xl"
              >
                <h2 className="text-sm font-bold mb-1">top merchants</h2>
                <p className="text-[10px] text-muted-foreground mb-4 uppercase tracking-wider">where you spend most</p>
                <div className="space-y-3">
                  {topMerchants.map(([name, amount], i) => (
                    <div key={name}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold truncate max-w-[60%]">{name}</span>
                        <span className="font-bold tabular-nums">{formatCompactCurrency(amount)}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${totalExpense > 0 ? (amount / totalExpense) * 100 : 0}%` }}
                          transition={{ duration: 0.6, delay: i * 0.05 }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Top People Paid */}
            {topPersons.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="glass-card p-6 rounded-3xl"
              >
                <h2 className="text-sm font-bold mb-1">paid to</h2>
                <p className="text-[10px] text-muted-foreground mb-4 uppercase tracking-wider">top people you pay</p>
                <div className="space-y-3">
                  {topPersons.map(([name, amount], i) => (
                    <div key={name}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-semibold truncate max-w-[60%]">{name}</span>
                        <span className="font-bold tabular-nums">{formatCompactCurrency(amount)}</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${totalExpense > 0 ? (amount / totalExpense) * 100 : 0}%` }}
                          transition={{ duration: 0.6, delay: i * 0.05 }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: CHART_COLORS[(i + 3) % CHART_COLORS.length] }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </div>

          {/* ── Right column ─────────────────────────────────────── */}
          <div className="lg:col-span-2 space-y-6">

            {/* Category Pie + legend */}
            {categoryData.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
              >
                <div className="glass-card p-6 rounded-3xl">
                  <h2 className="text-sm font-bold mb-1">by category</h2>
                  <p className="text-[10px] text-muted-foreground mb-4 uppercase tracking-wider">spending breakdown</p>
                  <div className="relative mb-4 w-full min-w-0 flex items-center justify-center">
                    {!mounted ? (
                      <div className="w-full h-[220px] bg-secondary/30 rounded-2xl animate-pulse" />
                    ) : (
                      <ResponsiveContainer width="100%" height={220} minWidth={0}>
                        <PieChart>
                          <Pie
                            data={categoryData}
                            cx="50%"
                            cy="50%"
                            innerRadius={65}
                            outerRadius={95}
                            paddingAngle={4}
                            dataKey="value"
                          >
                            {categoryData.map((entry, index) => (
                              <Cell key={index} fill={getCategoryColor(entry.id)} stroke="var(--background)" strokeWidth={2} />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              background: 'var(--card)',
                              color: 'var(--foreground)',
                              border: '1px solid var(--border)',
                              borderRadius: '14px',
                              fontSize: '11px',
                              padding: '8px 12px',
                              boxShadow: '0 10px 25px -5px rgba(0,0,0,0.3)'
                            }}
                            formatter={(value) => [formatCurrency(Number(value ?? 0))]}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    )}
                    {/* Donut Center Overlay */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-[9px] font-extrabold uppercase tracking-wider text-muted-foreground">Total</span>
                      <span className="text-sm font-black tabular-nums">{formatCompactCurrency(totalExpense)}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {categoryData.slice(0, 8).map((item) => {
                      const pct = totalExpense > 0 ? ((item.value / totalExpense) * 100).toFixed(0) : '0';
                      return (
                        <div
                          key={item.name}
                          className="flex items-center justify-between py-2 border-b border-border/40 last:border-0"
                        >
                          <div className="flex items-center gap-2.5">
                            <CategoryIcon id={item.id} showBadge className="w-7 h-7 p-1.5" size={14} />
                            <span className="text-xs font-bold text-foreground capitalize">{item.name}</span>
                          </div>
                          <div className="text-right">
                            <p className="text-xs font-extrabold tabular-nums">{formatCompactCurrency(item.value)}</p>
                            <p className="text-[10px] font-semibold text-muted-foreground">{pct}%</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {/* Payment Methods */}
            {paymentData.length > 0 && (
              <motion.div
                initial={{ opacity: 0, x: 16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 }}
              >
                <div className="glass-card p-6 rounded-3xl">
                  <h2 className="text-sm font-bold mb-1">payment methods</h2>
                  <p className="text-[10px] text-muted-foreground mb-4 uppercase tracking-wider">how you pay</p>
                  <div className="space-y-3">
                    {paymentData.map((pm, i) => {
                      const pct = totalExpense > 0 ? (pm.value / totalExpense) * 100 : 0;
                      return (
                        <div key={pm.id}>
                          <div className="flex items-center justify-between text-xs mb-1.5">
                            <span className="font-semibold flex items-center gap-1.5">
                              <PaymentMethodIcon id={pm.id} className="w-3.5 h-3.5" />
                              {pm.name}
                            </span>
                            <span className="font-bold tabular-nums">{formatCompactCurrency(pm.value)}</span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-secondary overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.6, delay: i * 0.06 }}
                              className="h-full rounded-full"
                              style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </motion.div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
