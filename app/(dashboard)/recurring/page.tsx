'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft, Repeat, Pause, Play, Trash2, Pencil,
  AlertTriangle, RefreshCw, Clock, Zap,
  CalendarClock, TrendingUp, PauseCircle
} from 'lucide-react';
import Link from 'next/link';
import {
  getRecurringExpenses,
  toggleRecurringPause,
  deleteRecurring,
  processMyRecurringExpenses,
} from '@/actions/expense';
import { unwrap, unwrapOr, messageOf } from '@/lib/action-result';
import { formatCurrency, formatCompactCurrency, getCategoryById, getCategoryTint } from '@/lib/constants';
import { CategoryIcon } from '@/components/ui/Icons';
import { toast } from 'sonner';
import { format, differenceInDays, isPast, isToday } from 'date-fns';
import type { IExpense } from '@/types';
import { useDialogBehaviour } from '@/components/ui/Modal';

type Filter = 'all' | 'active' | 'paused';

function getDaysLabel(nextDueDate: Date | string | undefined) {
  if (!nextDueDate) return { label: 'No date set', color: 'text-muted-foreground', urgent: false };
  const d = new Date(nextDueDate);
  if (isToday(d)) return { label: 'Due today', color: 'text-warning-foreground', urgent: true };
  if (isPast(d)) {
    const daysAgo = Math.abs(differenceInDays(d, new Date()));
    return { label: `${daysAgo}d overdue`, color: 'text-danger-foreground', urgent: true };
  }
  const daysLeft = differenceInDays(d, new Date());
  if (daysLeft <= 3) return { label: `Due in ${daysLeft}d`, color: 'text-warning-foreground', urgent: true };
  return { label: `Due in ${daysLeft}d`, color: 'text-success-foreground', urgent: false };
}

function FrequencyBadge({ freq }: { freq: string }) {
  const colors: Record<string, string> = {
    daily: 'bg-violet-500/10 text-violet-500 border-violet-500/20',
    weekly: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
    monthly: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20',
    yearly: 'bg-amber-500/10 text-amber-500 border-amber-500/20',
  };
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${colors[freq] || colors.monthly}`}>
      {freq}
    </span>
  );
}

export default function RecurringPage() {
  const [expenses, setExpenses] = useState<IExpense[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<IExpense | null>(null);
  const [deleting, setDeleting] = useState(false);
  const deleteDialogRef = useRef<HTMLDivElement>(null);
  const [deleteChildren, setDeleteChildren] = useState(false);
  const [processing, setProcessing] = useState(false);

  // Escape / focus trap / focus restore / scroll lock for the delete dialog.
  // Dismissal is disabled mid-delete so the user cannot walk away from an
  // in-flight destructive request and be left unsure whether it landed.
  useDialogBehaviour(
    Boolean(deleteTarget),
    useCallback(() => {
      setDeleteTarget(null);
      setDeleteChildren(false);
    }, []),
    deleteDialogRef,
    { closeOnEscape: !deleting }
  );

  const loadExpenses = useCallback(async () => {
    try {
      const data = unwrapOr(await getRecurringExpenses(), []) as unknown as IExpense[];
      setExpenses(data);
    } catch (error) {
      toast.error(messageOf(error, 'Failed to load recurring expenses'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Fetch-on-mount: every setState in this loader happens after an await,
    // so it cannot cascade renders the way the rule guards against.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadExpenses();
  }, [loadExpenses]);

  const filtered = expenses.filter(e => {
    if (filter === 'active') return !e.isPaused;
    if (filter === 'paused') return e.isPaused;
    return true;
  });

  const activeCount = expenses.filter(e => !e.isPaused).length;
  const pausedCount = expenses.filter(e => e.isPaused).length;
  const monthlyTotal = expenses
    .filter(e => !e.isPaused)
    .reduce((sum, e) => {
      const amount = e.amount;
      switch (e.recurringFrequency) {
        case 'daily':
          return sum + (amount * 30);
        case 'weekly':
          return sum + (amount * 4.33);
        case 'monthly':
          return sum + amount;
        case 'yearly':
          return sum + (amount / 12);
        default:
          return sum + amount;
      }
    }, 0);

  const handleTogglePause = async (id: string) => {
    setTogglingId(id);
    try {
      unwrap(await toggleRecurringPause(id));
      setExpenses(prev => prev.map(e => e._id === id ? { ...e, isPaused: !e.isPaused } : e));
      const exp = expenses.find(e => e._id === id);
      toast.success(exp?.isPaused ? 'Resumed recurring expense' : 'Paused recurring expense');
    } catch (error) {
      toast.error(messageOf(error, 'Failed to update recurring'));
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      unwrap(await deleteRecurring(deleteTarget._id, deleteChildren));
      setExpenses(prev => prev.filter(e => e._id !== deleteTarget._id));
      toast.success('Recurring expense deleted');
      setDeleteTarget(null);
      setDeleteChildren(false);
    } catch (error) {
      toast.error(messageOf(error, 'Failed to delete recurring'));
    } finally {
      setDeleting(false);
    }
  };

  const handleManualProcess = async () => {
    setProcessing(true);
    try {
      const { processed } = unwrap(await processMyRecurringExpenses());
      toast.success(`Processed ${processed} recurring expense${processed !== 1 ? 's' : ''}`);
      await loadExpenses();
    } catch (error) {
      toast.error(messageOf(error, 'Failed to process recurring expenses'));
    } finally {
      setProcessing(false);
    }
  };

  const FILTERS: { key: Filter; label: string }[] = [
    { key: 'all', label: 'All' },
    { key: 'active', label: 'Active' },
    { key: 'paused', label: 'Paused' },
  ];

  return (
    <div className="page-content pb-16 max-w-xl space-y-6">

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3"
      >
        <Link
          href="/profile"
          className="w-8 h-8 rounded-xl bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft size={16} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Repeat size={20} className="text-violet-500" />
            Recurring
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">auto-scheduled expenses</p>
        </div>
      </motion.div>

      {/* Stats */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.05 }}
        className="grid grid-cols-2 sm:grid-cols-3 gap-3"
      >
        <div className="p-4 rounded-2xl bg-secondary/40 border border-border/40 space-y-1">
          <div className="flex items-center gap-1.5 text-success-foreground">
            <Zap size={12} />
            <p className="text-[10px] font-bold uppercase tracking-wider">Active</p>
          </div>
          <p className="text-2xl font-black">{activeCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-secondary/40 border border-border/40 space-y-1">
          <div className="flex items-center gap-1.5 text-warning-foreground">
            <PauseCircle size={12} />
            <p className="text-[10px] font-bold uppercase tracking-wider">Paused</p>
          </div>
          <p className="text-2xl font-black">{pausedCount}</p>
        </div>
        <div className="p-4 rounded-2xl bg-secondary/40 border border-border/40 space-y-1">
          <div className="flex items-center gap-1.5 text-violet-500">
            <TrendingUp size={12} />
            <p className="text-[10px] font-bold uppercase tracking-wider">Monthly Out</p>
          </div>
          <p className="text-lg font-black leading-tight text-danger">{formatCompactCurrency(monthlyTotal)}</p>
        </div>
      </motion.div>

      {/* Filter Tabs */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.08 }}
        className="flex gap-2 overflow-x-auto pb-1 no-scrollbar"
      >
        {FILTERS.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`shrink-0 text-xs font-semibold px-3 py-1.5 rounded-full border transition-all cursor-pointer ${
              filter === f.key
                ? 'bg-foreground text-background border-foreground'
                : 'bg-transparent text-muted-foreground border-border/60 hover:text-foreground'
            }`}
          >
            {f.label}
          </button>
        ))}

        {/* Process Now button */}
        <button
          onClick={handleManualProcess}
          disabled={processing}
          className="shrink-0 ml-auto flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-500 hover:bg-violet-500/20 transition-all cursor-pointer disabled:opacity-50"
        >
          <RefreshCw size={11} className={processing ? 'animate-spin' : ''} />
          {processing ? 'Running...' : 'Process Now'}
        </button>
      </motion.div>

      {/* Expense Cards */}
      <div className="space-y-3">
        <AnimatePresence mode="popLayout">
          {loading ? (
            [...Array(3)].map((_, i) => (
              <div key={i} className="p-4 rounded-2xl bg-secondary/30 animate-pulse space-y-3 h-24" />
            ))
          ) : filtered.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-16 space-y-4"
            >
              <div className="w-16 h-16 rounded-3xl bg-violet-500/10 flex items-center justify-center">
                <CalendarClock size={28} className="text-violet-500/60" />
              </div>
              <div className="text-center space-y-1">
                <p className="font-bold text-base">No recurring expenses</p>
                <p className="text-xs text-muted-foreground">
                  {filter === 'all'
                    ? 'Mark an expense as recurring when adding it to get started'
                    : `No ${filter} recurring expenses found`}
                </p>
              </div>
              <Link
                href="/add"
                className="mt-2 px-5 py-2.5 rounded-full bg-foreground text-background text-xs font-bold hover:opacity-90 transition-opacity"
              >
                Add Recurring Expense
              </Link>
            </motion.div>
          ) : (
            filtered.map((expense, idx) => {
              const cat = getCategoryById(expense.category);
              const { label: dueLabel, color: dueColor, urgent } = getDaysLabel(expense.nextDueDate);
              const isToggling = togglingId === expense._id;

              return (
                <motion.div
                  key={expense._id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ delay: idx * 0.04 }}
                  className={`p-4 rounded-2xl border transition-all ${
                    expense.isPaused
                      ? 'bg-secondary/20 border-border/30 opacity-60'
                      : 'bg-secondary/40 border-border/50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Category icon */}
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center text-lg shrink-0"
                      style={{ background: getCategoryTint(expense.category) }}
                    >
                      <CategoryIcon id={expense.category} size={20} />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-sm truncate">{expense.title}</p>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <FrequencyBadge freq={expense.recurringFrequency || 'monthly'} />
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                           <p className="font-black text-base">{formatCompactCurrency(expense.amount)}</p>
                        </div>
                      </div>

                      {/* Due date */}
                      <div className={`flex items-center gap-1 mt-2 text-xs font-semibold ${dueColor}`}>
                        <Clock size={11} />
                        <span>{dueLabel}</span>
                        {expense.nextDueDate && (
                          <span className="text-muted-foreground font-normal">
                            · {format(new Date(expense.nextDueDate), 'MMM d, yyyy')}
                          </span>
                        )}
                        {urgent && !expense.isPaused && (
                          <span className="ml-auto flex items-center gap-0.5 text-danger-foreground animate-pulse">
                            <AlertTriangle size={10} aria-hidden="true" />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border/30">
                    {/* Pause/Resume */}
                    <button
                      onClick={() => handleTogglePause(expense._id)}
                      disabled={isToggling}
                      className={`flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg transition-all cursor-pointer disabled:opacity-50 ${
                        expense.isPaused
                          ? 'bg-success-subtle text-success-foreground hover:bg-success/20'
                          : 'bg-warning-subtle text-warning-foreground hover:bg-warning/20'
                      }`}
                    >
                      {isToggling ? (
                        <RefreshCw size={11} className="animate-spin" />
                      ) : expense.isPaused ? (
                        <Play size={11} />
                      ) : (
                        <Pause size={11} />
                      )}
                      {expense.isPaused ? 'Resume' : 'Pause'}
                    </button>

                    {/* Edit */}
                    <Link
                      href={`/add?edit=${expense._id}`}
                      className="flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 transition-all"
                    >
                      <Pencil size={11} />
                      Edit
                    </Link>

                    {/* Delete */}
                    <button
                      onClick={() => setDeleteTarget(expense)}
                      className="flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-lg bg-danger-subtle text-danger-foreground hover:bg-danger/20 transition-all cursor-pointer ml-auto"
                    >
                      <Trash2 size={11} />
                      Delete
                    </button>
                  </div>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {deleteTarget && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              aria-hidden="true"
              className="fixed inset-0 bg-black/60 z-40 backdrop-blur-sm"
              onClick={() => !deleting && setDeleteTarget(null)}
            />
            <motion.div
              ref={deleteDialogRef}
              initial={{ opacity: 0, scale: 0.9, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 40 }}
              transition={{ type: 'spring', damping: 25, stiffness: 400 }}
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="delete-recurring-title"
              aria-describedby="delete-recurring-desc"
              tabIndex={-1}
              className="fixed bottom-0 left-0 right-0 z-50 p-4 md:top-1/2 md:left-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:bottom-auto md:max-w-sm outline-none"
            >
              <div className="bg-background rounded-3xl border border-border p-6 shadow-2xl space-y-4">
                {/* Delete dialog icon */}
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-danger-subtle flex items-center justify-center text-danger-foreground">
                    <Trash2 size={18} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 id="delete-recurring-title" className="font-bold">Delete recurring template?</h2>
                    <p id="delete-recurring-desc" className="text-xs text-muted-foreground">
                      {deleteTarget.title} · {deleteTarget.recurringFrequency}
                    </p>
                  </div>
                </div>

                {/* Delete children option */}
                <label
                  htmlFor="delete-recurring-children"
                  className="flex items-start gap-3 p-3 rounded-xl border border-border/50 bg-secondary/30 cursor-pointer"
                >
                  <input
                    id="delete-recurring-children"
                    type="checkbox"
                    checked={deleteChildren}
                    onChange={e => setDeleteChildren(e.target.checked)}
                    className="mt-0.5 accent-red-500"
                  />
                  <div>
                    <p className="text-sm font-semibold">Also delete all past entries</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Removes all auto-generated expenses from this recurring template
                    </p>
                  </div>
                </label>

                <div className="flex gap-3">
                  <button
                    onClick={() => { setDeleteTarget(null); setDeleteChildren(false); }}
                    disabled={deleting}
                    className="flex-1 py-2.5 rounded-2xl border border-border text-sm font-semibold hover:bg-secondary transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDelete}
                    disabled={deleting}
                    className="flex-1 py-2.5 rounded-2xl bg-danger text-destructive-foreground text-sm font-bold hover:bg-danger/90 transition-colors cursor-pointer disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {deleting ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    {deleting ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

