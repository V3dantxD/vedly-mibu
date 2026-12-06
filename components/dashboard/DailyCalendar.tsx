'use client';

import { useState, useEffect, useMemo } from 'react';
import { getCalendarData } from '@/actions/expense';
import { unwrapOr } from '@/lib/action-result';
import { ChevronLeft, ChevronRight, X, Calendar as CalendarIcon, Zap, TrendingUp, RefreshCw } from 'lucide-react';
import { format, startOfMonth, endOfMonth } from 'date-fns';

export interface DateRange {
  from: Date | null;
  to: Date | null;
}

interface DailyCalendarProps {
  dateRange?: DateRange;
  onRangeChange?: (range: DateRange) => void;
}

function formatCompactValue(value: number): string {
  if (value >= 10000000) {
    return `${(value / 10000000).toFixed(1).replace(/\.0$/, '')}Cr`;
  }
  if (value >= 100000) {
    return `${(value / 100000).toFixed(1).replace(/\.0$/, '')}L`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return String(value);
}

function isSameDay(a: Date, b: Date) {
  return (
    a.getDate() === b.getDate() &&
    a.getMonth() === b.getMonth() &&
    a.getFullYear() === b.getFullYear()
  );
}

function isBetween(day: Date, from: Date, to: Date) {
  const d = day.getTime();
  const f = new Date(from); f.setHours(0,0,0,0);
  const t = new Date(to); t.setHours(23,59,59,999);
  return d > f.getTime() && d < t.getTime();
}

export default function DailyCalendar({
  dateRange = { from: null, to: null },
  onRangeChange = () => {},
}: DailyCalendarProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [dailyData, setDailyData] = useState<Record<number, { expense: number }>>({});
  const [loading, setLoading] = useState(true);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  useEffect(() => {
    let ignore = false;
    async function fetchData() {
      try {
        const res = await getCalendarData(year, month);
        if (!ignore) {
          setDailyData(unwrapOr(res, {}));
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    fetchData();

    return () => {
      ignore = true;
    };
  }, [year, month]);

  const handlePrevMonth = () => {
    setLoading(true);
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setLoading(true);
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleSelectToday = () => {
    const today = new Date();
    setCurrentDate(today);
    onRangeChange({ from: today, to: null });
  };

  const handleSelectThisMonth = () => {
    const today = new Date();
    setCurrentDate(today);
    const start = startOfMonth(today);
    const end = endOfMonth(today);
    onRangeChange({ from: start, to: end });
  };

  const handleDayClick = (day: number) => {
    const clicked = new Date(year, month, day);

    if (!dateRange.from && !dateRange.to) {
      onRangeChange({ from: clicked, to: null });
      return;
    }

    if (dateRange.from && !dateRange.to) {
      if (isSameDay(clicked, dateRange.from)) {
        onRangeChange({ from: null, to: null });
        return;
      }
      if (clicked < dateRange.from) {
        onRangeChange({ from: clicked, to: dateRange.from });
      } else {
        onRangeChange({ from: dateRange.from, to: clicked });
      }
      return;
    }

    onRangeChange({ from: clicked, to: null });
  };

  const handleClear = () => {
    onRangeChange({ from: null, to: null });
  };

  const firstDayIndex = new Date(year, month, 1).getDay();
  const numDays = new Date(year, month + 1, 0).getDate();

  const dayNumbers = Array.from({ length: numDays }, (_, i) => i + 1);
  const blanks = Array.from({ length: firstDayIndex }, (_, i) => i);

  // Month Statistics
  const monthStats = useMemo(() => {
    const entries = Object.entries(dailyData);
    const total = entries.reduce((sum, [_, d]) => sum + (d.expense || 0), 0);
    const activeCount = entries.filter(([_, d]) => d.expense > 0).length;
    let peakDay = 0;
    let peakAmount = 0;
    entries.forEach(([dStr, val]) => {
      if (val.expense > peakAmount) {
        peakAmount = val.expense;
        peakDay = Number(dStr);
      }
    });
    const maxExpense = Math.max(peakAmount, 1);
    return { total, activeCount, peakDay, peakAmount, maxExpense };
  }, [dailyData]);

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const rangeLabel = (() => {
    if (dateRange.from && dateRange.to) {
      return `${format(dateRange.from, 'MMM d')} → ${format(dateRange.to, 'MMM d, yyyy')}`;
    }
    if (dateRange.from) {
      return `${format(dateRange.from, 'MMM d')} → Pick End Date`;
    }
    return null;
  })();

  return (
    <div className="p-4 sm:p-6 rounded-3xl bg-card border border-border/60 shadow-lg space-y-4 max-w-full overflow-hidden">
      
      {/* Top Controls & Month Metrics Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/40 pb-4">
        
        {/* Month Selector Title */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-secondary/80 border border-border/50 flex items-center justify-center text-foreground shrink-0 shadow-sm">
            <CalendarIcon size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-black tracking-tight text-foreground">
                {monthNames[month]} {year}
              </h3>
              {loading && <RefreshCw size={12} className="animate-spin text-muted-foreground" />}
            </div>
            <p className="text-[10px] sm:text-xs font-bold text-muted-foreground truncate">
              {rangeLabel ?? `${monthStats.activeCount} active spending days this month`}
            </p>
          </div>
        </div>

        {/* Action Controls & Navigation */}
        <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap justify-between sm:justify-end">
          <div className="flex items-center gap-1">
            <button
              onClick={handleSelectToday}
              className="px-2.5 py-1 rounded-full bg-secondary hover:bg-muted text-foreground text-[10px] font-extrabold transition-all border border-border/50 cursor-pointer"
            >
              Today
            </button>
            <button
              onClick={handleSelectThisMonth}
              className="px-2.5 py-1 rounded-full bg-secondary hover:bg-muted text-foreground text-[10px] font-extrabold transition-all border border-border/50 cursor-pointer"
            >
              This Month
            </button>
            {(dateRange.from || dateRange.to) && (
              <button
                onClick={handleClear}
                aria-label="Clear date range"
                className="px-2.5 py-1 rounded-full bg-foreground text-background text-[10px] font-extrabold flex items-center gap-1 transition-all cursor-pointer shadow-sm"
              >
                <X size={10} /> Clear
              </button>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={handlePrevMonth}
              aria-label="Previous month"
              className="w-8 h-8 rounded-full bg-secondary/70 hover:bg-secondary flex items-center justify-center transition-all border border-border/40 cursor-pointer text-foreground"
            >
              <ChevronLeft size={16} />
            </button>
            <button
              onClick={handleNextMonth}
              aria-label="Next month"
              className="w-8 h-8 rounded-full bg-secondary/70 hover:bg-secondary flex items-center justify-center transition-all border border-border/40 cursor-pointer text-foreground"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>

      {/* Month Insights Summary Cards */}
      <div className="grid grid-cols-3 gap-2 py-1">
        <div className="p-2.5 rounded-2xl bg-secondary/30 border border-border/30 flex flex-col justify-center">
          <span className="text-[9px] font-extrabold uppercase text-muted-foreground tracking-wider flex items-center gap-1">
            <Zap size={10} className="text-amber-500" /> Month Spend
          </span>
          <span className="text-xs sm:text-sm font-black tabular-nums text-foreground mt-0.5">
            ₹{formatCompactValue(monthStats.total)}
          </span>
        </div>

        <div className="p-2.5 rounded-2xl bg-secondary/30 border border-border/30 flex flex-col justify-center">
          <span className="text-[9px] font-extrabold uppercase text-muted-foreground tracking-wider flex items-center gap-1">
            <TrendingUp size={10} className="text-rose-500" /> Peak Day
          </span>
          <span className="text-xs sm:text-sm font-black tabular-nums text-foreground mt-0.5 truncate">
            {monthStats.peakDay > 0 ? `${monthNames[month].slice(0,3)} ${monthStats.peakDay}` : '—'}
          </span>
        </div>

        <div className="p-2.5 rounded-2xl bg-secondary/30 border border-border/30 flex flex-col justify-center">
          <span className="text-[9px] font-extrabold uppercase text-muted-foreground tracking-wider">Active Days</span>
          <span className="text-xs sm:text-sm font-black tabular-nums text-foreground mt-0.5">
            {monthStats.activeCount} / {numDays}
          </span>
        </div>
      </div>

      {/* Days of Week Header */}
      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-black text-muted-foreground uppercase tracking-wider py-1">
        <span>Sun</span>
        <span>Mon</span>
        <span>Tue</span>
        <span>Wed</span>
        <span>Thu</span>
        <span>Fri</span>
        <span>Sat</span>
      </div>

      {/* Main Responsive 7-Column Grid */}
      <div
        aria-busy={loading}
        className={`grid grid-cols-7 gap-1 sm:gap-1.5 transition-opacity duration-200 ${loading ? 'opacity-40' : 'opacity-100'}`}
      >
        {blanks.map((b) => (
          <div key={`blank-${b}`} className="min-h-[44px] sm:min-h-[56px] rounded-xl bg-transparent" />
        ))}

        {dayNumbers.map((day) => {
          const dayStats = dailyData[day] || { expense: 0 };
          const thisDay = new Date(year, month, day);

          const isFrom = dateRange.from && isSameDay(thisDay, dateRange.from);
          const isTo = dateRange.to && isSameDay(thisDay, dateRange.to);
          const isInRange = dateRange.from && dateRange.to && isBetween(thisDay, dateRange.from, dateRange.to);
          const isEndpoint = isFrom || isTo;
          const isTodayDay = isSameDay(thisDay, new Date());

          const ratio = dayStats.expense / monthStats.maxExpense;

          const getTileStyle = () => {
            if (isEndpoint) {
              return 'bg-foreground text-background border-foreground scale-[1.05] shadow-lg shadow-foreground/20 z-10 font-black';
            }
            if (isInRange) {
              return 'bg-foreground/15 border-foreground/30 text-foreground font-extrabold';
            }
            if (isTodayDay) {
              return 'bg-background border-foreground/50 ring-2 ring-foreground/30 text-foreground font-black';
            }
            if (dayStats.expense <= 0) {
              return 'bg-secondary/25 border-border/40 text-foreground/70 hover:bg-secondary/60 hover:border-foreground/30';
            }
            if (ratio <= 0.25) {
              return 'bg-emerald-500/18 border-emerald-500/35 text-emerald-950 dark:text-emerald-200 font-extrabold hover:bg-emerald-500/28 shadow-xs';
            }
            if (ratio <= 0.65) {
              return 'bg-amber-500/22 border-amber-500/45 text-amber-950 dark:text-amber-200 font-black hover:bg-amber-500/35 shadow-xs';
            }
            return 'bg-rose-500/28 border-rose-500/55 text-rose-950 dark:text-rose-200 font-black hover:bg-rose-500/40 shadow-sm';
          };

          return (
            <div key={`day-${day}`} className="relative group">
              <button
                type="button"
                onClick={() => handleDayClick(day)}
                onMouseEnter={() => setHoveredDay(day)}
                onMouseLeave={() => setHoveredDay(null)}
                aria-label={`${monthNames[month]} ${day}, ${year}`}
                aria-pressed={!!(isFrom || isTo)}
                className={`w-full aspect-square p-1 sm:p-1.5 rounded-2xl border flex flex-col justify-between items-center transition-all duration-150 cursor-pointer select-none relative ${getTileStyle()}`}
              >
                {/* Tile Header: Day Number + Today Dot */}
                <div className="w-full flex items-center justify-between">
                  <span className={`text-[10px] sm:text-xs font-black ${isEndpoint ? 'text-background' : ''}`}>
                    {day}
                  </span>
                  {isTodayDay && (
                    <span className={`w-1.5 h-1.5 rounded-full ${isEndpoint ? 'bg-background' : 'bg-foreground'}`} />
                  )}
                </div>

                {/* Daily Expense Amount */}
                <div className="w-full text-center my-auto">
                  {dayStats.expense > 0 ? (
                    <span className={`text-[8px] sm:text-[10px] font-black tabular-nums block truncate ${
                      isEndpoint ? 'text-background/90' : ''
                    }`}>
                      -₹{formatCompactValue(dayStats.expense)}
                    </span>
                  ) : (
                    <span className="text-[9px] opacity-20 font-medium block">•</span>
                  )}
                </div>
              </button>

              {/* Hover Floating Details Card */}
              {hoveredDay === day && dayStats.expense > 0 && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-30 p-2.5 rounded-2xl bg-popover text-popover-foreground border border-border shadow-xl min-w-[130px] pointer-events-none animate-scale-in">
                  <p className="text-[9px] font-extrabold uppercase text-muted-foreground tracking-wider mb-0.5">
                    {monthNames[month]} {day}, {year}
                  </p>
                  <p className="text-xs font-black tabular-nums text-foreground">
                    -₹{dayStats.expense.toLocaleString('en-IN')}
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer Legend & Helper Guidance */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-t border-border/40 pt-3 text-[10px] font-bold text-muted-foreground">
        <div className="flex items-center gap-3">
          <span className="uppercase tracking-wider">Spending Intensity:</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Low</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" /> Med</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" /> High</span>
        </div>

        {dateRange.from && !dateRange.to ? (
          <span className="text-primary font-black animate-pulse text-right">
            Tap an end date to complete range
          </span>
        ) : (
          <span className="text-right font-medium">Tap any date or select range</span>
        )}
      </div>

    </div>
  );
}

