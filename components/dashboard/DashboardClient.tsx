'use client';

import { useEffect, useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, ChevronDown, X, BarChart3, Plus,
  ArrowUpRight, ChevronRight, Wallet, AlertTriangle, Repeat, Clock,
} from 'lucide-react';
import { getDashboardData, getUpcomingBills, getUserPreferences } from '@/actions/expense';
import { unwrapOr } from '@/lib/action-result';
import { formatCurrency, formatCompactCurrency, getCategoryById, getCategoryColor } from '@/lib/constants';
import SpendingChart from '@/components/dashboard/SpendingChart';
import { CategoryIcon } from '@/components/ui/Icons';
import DailyCalendar, { DateRange } from '@/components/dashboard/DailyCalendar';
import TransactionDetailModal from '@/components/expense/TransactionDetailModal';
import type { DashboardData, ITransaction } from '@/types';
import { format, isToday, isYesterday, eachDayOfInterval, addDays, isSameDay } from 'date-fns';
import Link from 'next/link';
import { useMemo } from 'react';

const PERIODS = ['today', 'this week', 'this month', 'all time'];

export interface DashboardClientProps {
  initialData: DashboardData | null;
  initialUpcomingBills: ITransaction[];
  initialMonthlyBudget: number;
}

export default function DashboardClient({
  initialData,
  initialUpcomingBills,
  initialMonthlyBudget,
}: DashboardClientProps) {
  const [data, setData] = useState<DashboardData | null>(initialData);
  const [loading, setLoading] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState('this month');
  const [showPeriodDropdown, setShowPeriodDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>({ from: null, to: null });
  const [monthlyBudget, setMonthlyBudget] = useState(initialMonthlyBudget);
  const [selectedTransaction, setSelectedTransaction] = useState<ITransaction | null>(null);
  const [upcomingBills, setUpcomingBills] = useState<ITransaction[]>(initialUpcomingBills);
  const dropdownRef = useRef<HTMLDivElement>(null);
  /** Skip the initial render — data was already server-fetched for 'this month'. */
  const isFirstRender = useRef(true);

  // Click-outside-to-close for period dropdown
  useEffect(() => {
    if (!showPeriodDropdown) return;
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowPeriodDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showPeriodDropdown]);

  // Keyboard: Escape closes, ArrowUp/Down moves focus through period options
  useEffect(() => {
    if (!showPeriodDropdown) return;
    function handleKeyDown(e: KeyboardEvent) {
      const menu = dropdownRef.current;
      if (!menu) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        setShowPeriodDropdown(false);
        menu.querySelector<HTMLElement>('#period-selector')?.focus();
        return;
      }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const items = Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitemradio"]'));
      if (!items.length) return;
      e.preventDefault();
      const current = items.indexOf(document.activeElement as HTMLElement);
      const step = e.key === 'ArrowDown' ? 1 : -1;
      const next = current === -1
        ? (step === 1 ? 0 : items.length - 1)
        : (current + step + items.length) % items.length;
      items[next].focus();
    }
    document.addEventListener('keydown', handleKeyDown, true);
    return () => document.removeEventListener('keydown', handleKeyDown, true);
  }, [showPeriodDropdown]);

  // Re-fetch when the user picks a different period. Skip the mount fire —
  // the RSC page already prefetched 'this month' and passed it as initialData.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    async function loadData() {
      setLoading(true);
      try {
        const [dashboardData, prefs, bills] = await Promise.all([
          getDashboardData(selectedPeriod),
          getUserPreferences(),
          getUpcomingBills(7),
        ]);
        setData(unwrapOr(dashboardData, null) as DashboardData | null);
        setUpcomingBills(unwrapOr(bills, []) as unknown as ITransaction[]);
        const preferences = unwrapOr(prefs, null) as { monthlyBudget?: number } | null;
        if (preferences?.monthlyBudget) setMonthlyBudget(preferences.monthlyBudget);
      } catch (error) {
        console.error('Failed to load dashboard:', error);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [selectedPeriod]);

  const hasDateFilter = !!(dateRange.from || dateRange.to);

  const filteredTransactions = data?.recentTransactions?.filter((tx) => {
    if (dateRange.from) {
      const txDate = new Date(tx.date);
      const from = new Date(dateRange.from); from.setHours(0, 0, 0, 0);
      const to = dateRange.to ? new Date(dateRange.to) : new Date(dateRange.from);
      to.setHours(23, 59, 59, 999);
      if (txDate < from || txDate > to) return false;
    }
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase().trim();
    const category = getCategoryById(tx.category);
    return (
      tx.title.toLowerCase().includes(query) ||
      (tx.merchant && tx.merchant.toLowerCase().includes(query)) ||
      (tx.paidTo && tx.paidTo.toLowerCase().includes(query)) ||
      (category && category.name.toLowerCase().includes(query))
    );
  }) || [];

  const chartData = useMemo(() => {
    if (!hasDateFilter || !dateRange.from) {
      return data?.monthlyData || [];
    }

    const startDate = new Date(dateRange.from); startDate.setHours(0, 0, 0, 0);
    const endDate = dateRange.to ? new Date(dateRange.to) : new Date(dateRange.from);
    endDate.setHours(23, 59, 59, 999);

    let days: Date[] = [];
    if (isSameDay(startDate, endDate)) {
      for (let i = -3; i <= 3; i++) {
        days.push(addDays(startDate, i));
      }
    } else {
      days = eachDayOfInterval({ start: startDate, end: endDate });
    }

    const dailyTotals: Record<string, number> = {};
    filteredTransactions.forEach((tx) => {
      const key = format(new Date(tx.date), 'yyyy-MM-dd');
      dailyTotals[key] = (dailyTotals[key] || 0) + tx.amount;
    });

    return days.map((d) => {
      const key = format(d, 'yyyy-MM-dd');
      const dayLabel = format(d, 'MMM d');
      const expense = dailyTotals[key] || 0;
      return {
        month: dayLabel,
        amount: expense,
        expense,
      };
    });
  }, [hasDateFilter, dateRange, filteredTransactions, data?.monthlyData]);

  const groupedTransactions: Record<string, ITransaction[]> = {};
  const transactionsToDisplay = hasDateFilter
    ? filteredTransactions
    : filteredTransactions.slice(0, 10);
  transactionsToDisplay.forEach((tx) => {
    const date = new Date(tx.date);
    let label = format(date, 'MMM d');
    if (isToday(date)) label = 'today';
    else if (isYesterday(date)) label = 'yesterday';
    if (!groupedTransactions[label]) groupedTransactions[label] = [];
    groupedTransactions[label].push(tx);
  });

  const totalExpense = data?.recentTransactions?.reduce((s, tx) => s + tx.amount, 0) || 0;
  const currentMonthExpense = data?.totalExpenses || 0;
  const budgetPercent = monthlyBudget > 0 ? Math.min((currentMonthExpense / monthlyBudget) * 100, 100) : 0;
  const budgetStatus = budgetPercent >= 100 ? 'exceeded' : budgetPercent >= 80 ? 'warning' : 'ok';

  return (
    <div className="page-content-wide">
      <h1 className="sr-only">Dashboard</h1>

      {/* Header — period selector + search */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-8 relative z-20"
      >
        <div className="relative" ref={dropdownRef}>
          <button
            id="period-selector"
            onClick={() => setShowPeriodDropdown(!showPeriodDropdown)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-full border border-border bg-background text-sm font-semibold hover:bg-secondary transition-all capitalize text-foreground cursor-pointer shadow-sm"
            aria-expanded={showPeriodDropdown}
            aria-haspopup="menu"
            aria-label={`Time period: ${selectedPeriod}`}
            type="button"
          >
            {selectedPeriod}
            <ChevronDown aria-hidden="true" size={14} className={`transition-transform duration-200 ${showPeriodDropdown ? 'rotate-180' : ''}`} />
          </button>

          <AnimatePresence>
            {showPeriodDropdown && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.15 }}
                className="absolute left-0 mt-2 w-40 rounded-2xl border border-border bg-background p-1.5 shadow-xl z-30"
                role="menu"
                aria-label="Time period"
              >
                {PERIODS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => { setSelectedPeriod(p); setShowPeriodDropdown(false); }}
                    role="menuitemradio"
                    aria-checked={selectedPeriod === p}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold capitalize transition-colors cursor-pointer ${selectedPeriod === p ? 'bg-foreground text-background' : 'hover:bg-secondary text-foreground'}`}
                  >
                    {p}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex items-center gap-2">
          <AnimatePresence>
            {showSearch && (
              <motion.input
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 180, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                autoFocus
                aria-label="Search transactions"
                className="h-10 px-4 rounded-full border border-border bg-background text-sm outline-none"
              />
            )}
          </AnimatePresence>
          <button
            id="search-btn"
            onClick={() => { setShowSearch(!showSearch); if (showSearch) setSearchQuery(''); }}
            aria-label={showSearch ? 'Close search' : 'Open search'}
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-secondary transition-colors text-foreground bg-transparent cursor-pointer border border-border/60"
          >
            {showSearch ? <X size={18} /> : <Search size={18} />}
          </button>
        </div>
      </motion.div>

      {/* Desktop Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 items-start">
        {/* Left: Balance + Chart + Calendar */}
        <div className="lg:col-span-3 space-y-6">

          {/* Balance & Summary Row */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.05 }}
          >
            {loading ? (
              <div className="animate-pulse flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div className="space-y-2">
                  <div className="h-3 w-24 rounded bg-secondary/60" />
                  <div className="h-12 w-56 rounded-xl bg-secondary" />
                </div>
                <div className="flex gap-3">
                  <div className="flex-1 p-3 rounded-2xl bg-secondary/40 border border-border/30 space-y-2">
                    <div className="h-2.5 w-12 rounded bg-secondary" />
                    <div className="h-5 w-20 rounded bg-secondary" />
                  </div>
                </div>
              </div>
            ) : hasDateFilter ? (

              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-3">
                  {dateRange.from && dateRange.to
                    ? `range stats · ${format(dateRange.from, 'MMM d')} → ${format(dateRange.to, 'MMM d, yyyy')}`
                    : dateRange.from
                      ? `daily stats · ${format(dateRange.from, 'MMM d, yyyy')}`
                      : 'date stats'}
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div className="stat-card">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold block mb-1">personal</span>
                    <span className="text-base font-extrabold">
                      -{formatCompactCurrency(filteredTransactions.filter(tx => !tx.groupId).reduce((s, tx) => s + tx.amount, 0))}
                    </span>
                  </div>
                  <div className="stat-card">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold block mb-1">group</span>
                    <span className="text-base font-extrabold">
                      -{formatCompactCurrency(filteredTransactions.filter(tx => !!tx.groupId).reduce((s, tx) => s + tx.amount, 0))}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                <div>
                  <p id="total-spent-label" className="text-xs text-muted-foreground uppercase tracking-wider font-semibold mb-1.5">total spent</p>
                  {(() => {
                    const spentStr = formatCompactCurrency(data?.totalSpentAllTime || 0);
                    const getSpentFontSize = (len: number) => {
                      if (len > 18) return 'text-xl sm:text-2xl md:text-3xl';
                      if (len > 15) return 'text-2xl sm:text-3xl md:text-4xl';
                      if (len > 12) return 'text-3xl sm:text-4xl md:text-5xl';
                      return 'text-4xl md:text-5xl';
                    };
                    return (
                      <p aria-labelledby="total-spent-label"
                        className={`${getSpentFontSize(spentStr.length)} font-extrabold tracking-tight text-foreground tabular-nums whitespace-nowrap`}>
                        {spentStr}
                      </p>
                    );
                  })()}
                </div>
                <div className="flex gap-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <div className="w-7 h-7 rounded-full bg-secondary flex items-center justify-center">
                      <ArrowUpRight size={14} />
                    </div>
                    <div>
                      <p className="text-[10px] text-muted-foreground font-medium">spent</p>
                      <p>{formatCompactCurrency(totalExpense)}</p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>

          {/* Budget Progress Widget */}
          {loading ? (
            <div className="animate-pulse glass-card p-5 rounded-3xl">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-secondary" />
                  <div className="space-y-1.5">
                    <div className="h-3 w-28 rounded bg-secondary" />
                    <div className="h-2.5 w-20 rounded bg-secondary/60" />
                  </div>
                </div>
                <div className="space-y-1 text-right">
                  <div className="h-4 w-20 rounded bg-secondary" />
                  <div className="h-2.5 w-16 rounded bg-secondary/60" />
                </div>
              </div>
              <div className="h-2 w-full rounded-full bg-secondary" />
            </div>
          ) : monthlyBudget > 0 && !hasDateFilter && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }} className="glass-card p-5 rounded-3xl">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    budgetStatus === 'exceeded' ? 'bg-danger-subtle text-danger-foreground' :
                    budgetStatus === 'warning' ? 'bg-warning-subtle text-warning-foreground' :
                    'bg-success-subtle text-success-foreground'
                  }`}>
                    {budgetStatus !== 'ok' ? <AlertTriangle size={15} /> : <Wallet size={15} />}
                  </div>
                  <div>
                    <h2 className="text-xs font-bold text-foreground">monthly budget</h2>
                    <p className="text-[10px] text-muted-foreground font-medium">
                      {budgetStatus === 'exceeded' ? 'budget exceeded!' : budgetStatus === 'warning' ? 'approaching limit' : 'on track'}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold tabular-nums">{formatCompactCurrency(currentMonthExpense)}</p>
                  <p className="text-[10px] text-muted-foreground font-semibold">of {formatCompactCurrency(monthlyBudget)}</p>
                </div>
              </div>
              <div className="w-full h-2 rounded-full bg-secondary overflow-hidden">
                <motion.div initial={{ width: 0 }} animate={{ width: `${budgetPercent}%` }} transition={{ duration: 0.8, ease: 'easeOut' }}
                  className={`h-full rounded-full ${budgetStatus === 'exceeded' ? 'bg-danger' : budgetStatus === 'warning' ? 'bg-warning' : 'bg-success'}`} />
              </div>
              <p className="text-[10px] text-muted-foreground font-semibold mt-2 text-right tabular-nums">
                {formatCompactCurrency(Math.max(monthlyBudget - currentMonthExpense, 0))} remaining · {budgetPercent.toFixed(0)}% used
              </p>
            </motion.div>
          )}

          {/* Upcoming Bills Widget */}
          {!loading && upcomingBills.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.09 }} className="glass-card p-5 rounded-3xl space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-500">
                    <Repeat size={13} />
                  </div>
                  <div>
                    <h2 className="text-xs font-bold">Upcoming Bills</h2>
                    <p className="text-[10px] text-muted-foreground">due in the next 7 days</p>
                  </div>
                </div>
                <Link href="/recurring" className="text-[10px] font-bold text-violet-500 hover:text-violet-400 transition-colors flex items-center gap-0.5">
                  See all <ChevronRight size={10} />
                </Link>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
                {upcomingBills.map((bill) => {
                  const now = new Date(); now.setHours(0, 0, 0, 0);
                  const dueDate = new Date(bill.nextDueDate!);
                  const daysLeft = Math.ceil((dueDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
                  const isOverdue = daysLeft < 0;
                  const isDueToday = daysLeft === 0;
                  const isUrgent = daysLeft <= 3;
                  const urgencyClass = isOverdue ? 'border-danger/30 bg-danger-subtle'
                    : isDueToday ? 'border-warning/30 bg-warning-subtle'
                    : isUrgent ? 'border-warning/20 bg-warning-subtle/50'
                    : 'border-border/50 bg-secondary/30';
                  const dueText = isOverdue ? `${Math.abs(daysLeft)}d overdue` : isDueToday ? 'Due today' : `${daysLeft}d left`;
                  const dueTextColor = isOverdue ? 'text-danger-foreground' : isDueToday || isUrgent ? 'text-warning-foreground' : 'text-success-foreground';
                  return (
                    <Link key={bill._id} href="/recurring"
                      className={`shrink-0 min-w-[130px] p-3 rounded-2xl border flex flex-col gap-1.5 transition-all hover:scale-[1.02] ${urgencyClass}`}>
                      <div className="flex items-center justify-between">
                        <CategoryIcon id={bill.category} size={14} />
                        <span className={`text-[9px] font-bold uppercase tracking-wider ${dueTextColor} flex items-center gap-0.5`}>
                          <Clock size={8} />{dueText}
                        </span>
                      </div>
                      <p className="text-xs font-bold truncate">{bill.title}</p>
                      <p className="text-sm font-black">{formatCompactCurrency(bill.amount)}</p>
                      <p className="text-[9px] text-muted-foreground capitalize">{bill.recurringFrequency}</p>
                    </Link>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Chart Card */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-card p-6 rounded-3xl">
            {loading ? (
              <div className="animate-pulse space-y-2">
                <div className="h-4 w-32 rounded bg-secondary" />
                <div className="h-3 w-20 rounded bg-secondary/60 mb-4" />
                <div className="h-[210px] rounded-xl bg-secondary/40" />
              </div>
            ) : (
              <div className="space-y-6">
                <SpendingChart
                  data={chartData}
                  selectedMonth={selectedPeriod}
                  onSelectMonth={(m) => { setSelectedPeriod(m); setDateRange({ from: null, to: null }); }}
                />

                {hasDateFilter && filteredTransactions.length > 0 && (
                  <div className="border-t border-border/40 pt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">Range Category Breakdown</h3>
                      <span className="text-xs font-extrabold text-foreground tabular-nums">Total: {formatCompactCurrency(filteredTransactions.reduce((s, tx) => s + tx.amount, 0))}</span>
                    </div>
                    {(() => {
                      const totalSpent = filteredTransactions.reduce((s, tx) => s + tx.amount, 0);
                      const categoryTotals: Record<string, number> = {};
                      filteredTransactions.forEach(tx => { categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount; });
                      const sortedCategories = Object.entries(categoryTotals).sort((a, b) => b[1] - a[1]);
                      return (
                        <>
                          <div className="w-full h-2 rounded-full bg-secondary overflow-hidden flex" aria-hidden="true">
                            {sortedCategories.map(([catId, amount]) => (
                              <div key={catId} className="h-full transition-all duration-500"
                                style={{ width: `${totalSpent > 0 ? (amount / totalSpent) * 100 : 0}%`, backgroundColor: getCategoryColor(catId) }} />
                            ))}
                          </div>
                          <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-2">
                            {sortedCategories.map(([catId, amount]) => {
                              const cat = getCategoryById(catId);
                              const pct = totalSpent > 0 ? (amount / totalSpent) * 100 : 0;
                              return (
                                <li key={catId} className="flex items-center justify-between p-2 rounded-xl bg-background/50 border border-border/40">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <CategoryIcon id={cat.id} showBadge className="w-6 h-6 p-1 shrink-0" size={12} />
                                    <div className="min-w-0">
                                      <p className="text-[11px] font-bold text-foreground truncate capitalize">{cat.name}</p>
                                      <p className="text-[9px] text-muted-foreground font-semibold uppercase">{pct.toFixed(0)}%</p>
                                    </div>
                                  </div>
                                  <span className="text-[11px] font-extrabold text-foreground shrink-0 pl-1 tabular-nums">{formatCompactCurrency(amount)}</span>
                                </li>
                              );
                            })}
                          </ul>
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}
          </motion.div>

          {/* Month Selector Pills */}
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
            className="flex items-center gap-3 overflow-x-auto no-scrollbar">
            {loading ? (
              <div className="flex gap-2 animate-pulse">
                {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-7 w-10 rounded-full bg-secondary flex-shrink-0" />)}
              </div>
            ) : (
              data?.monthlyData?.map((m, i) => {
                const isActive = selectedPeriod.toLowerCase() === m.month.toLowerCase()
                  || (selectedPeriod === 'this month' && i === (data?.monthlyData?.length || 0) - 1);
                return (
                  <button key={m.month}
                    onClick={() => { setSelectedPeriod(m.month); setDateRange({ from: null, to: null }); }}
                    className={`month-pill bg-transparent border-0 cursor-pointer ${isActive ? 'active' : ''}`}>
                    {m.month}
                  </button>
                );
              })
            )}
          </motion.div>

          {/* Daily Calendar (Sticky on PC) */}
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }} className="lg:sticky lg:top-6 z-20">
            <DailyCalendar dateRange={dateRange} onRangeChange={setDateRange} />
          </motion.div>
        </div>

        {/* Right: Recent Transactions */}
        <div className="lg:col-span-2">
          <motion.div initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 }} className="glass-card p-5 md:p-6 rounded-3xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-base font-bold text-foreground">
                {loading
                  ? <span className="animate-pulse block h-4 w-36 rounded bg-secondary" />
                  : hasDateFilter ? 'filtered transactions' : 'recent transactions'}
              </h2>
              <div className="flex items-center gap-2">
                {!loading && hasDateFilter && (
                  <button onClick={() => setDateRange({ from: null, to: null })}
                    className="text-xs font-semibold text-muted-foreground hover:text-foreground flex items-center gap-1 bg-background px-2.5 py-1.5 rounded-full border border-border cursor-pointer">
                    <X size={11} /> clear
                  </button>
                )}
                <Link href="/history" className="text-xs font-semibold text-muted-foreground hover:text-foreground px-2.5 py-1.5 rounded-full bg-background border border-border transition-colors">
                  see all
                </Link>
              </div>
            </div>

            {dateRange.from && !dateRange.to && (
              <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                className="mb-4 p-3.5 rounded-2xl bg-background border border-border/60 flex flex-col gap-2">
                <span className="text-[10px] font-bold text-muted-foreground uppercase">{format(dateRange.from, 'MMMM d, yyyy')}</span>
                <Link href={`/add?date=${format(dateRange.from, 'yyyy-MM-dd')}`}
                  className="w-full h-9 rounded-xl bg-foreground text-background font-semibold text-xs flex items-center justify-center gap-2 hover:opacity-90 transition-all active:scale-[0.98]">
                  <Plus size={13} /> add expense for this date
                </Link>
              </motion.div>
            )}

            {loading ? (
              <div className="animate-pulse space-y-1">
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <div key={i} className="flex items-center gap-3 py-3 border-t border-border/30 first:border-t-0">
                    <div className="w-10 h-10 rounded-full bg-secondary flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-28 rounded bg-secondary" />
                      <div className="h-2.5 w-20 rounded bg-secondary/60" />
                    </div>
                    <div className="h-3.5 w-16 rounded bg-secondary" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="stagger-children">
                {Object.entries(groupedTransactions).map(([dateLabel, transactions]) => {
                  const dayTotal = transactions.reduce((sum, tx) => sum + tx.amount, 0);
                  return (
                    <div key={dateLabel} className="mb-5">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">{dateLabel}</span>
                        <span className="text-[10px] font-bold tabular-nums text-muted-foreground">-{formatCompactCurrency(dayTotal)}</span>
                      </div>
                      <div className="rounded-2xl bg-background border border-border/50 overflow-hidden divide-y divide-border/50">
                        {transactions.map((tx) => {
                          const category = getCategoryById(tx.category);
                          return (
                            <button key={tx._id} onClick={() => setSelectedTransaction(tx)}
                              className="flex items-center gap-3 px-3.5 py-3 w-full text-left hover:bg-secondary/30 transition-colors cursor-pointer">
                              <CategoryIcon id={category.id} showBadge className="w-9 h-9 shrink-0 p-2" size={18} />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-semibold truncate text-foreground">{tx.title}</p>
                                <p className="text-[11px] text-muted-foreground truncate">
                                  {tx.merchant || tx.paidTo || category.name}{tx.groupId ? ' · Group' : ''}
                                </p>
                              </div>
                              <span className="text-sm font-semibold tabular-nums text-foreground">-{formatCompactCurrency(tx.amount)}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {filteredTransactions.length === 0 && (
                  <div className="text-center py-16">
                    <div className="flex justify-center mb-3">
                      <BarChart3 size={36} className="text-muted-foreground/30" aria-hidden="true" />
                    </div>
                    <p className="text-sm text-muted-foreground font-medium">no transactions found</p>
                    <p className="text-xs text-muted-foreground/70 mt-1">try a different period or add a transaction</p>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </div>
      </div>

      <TransactionDetailModal
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
    </div>
  );
}
