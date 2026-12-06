'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, SlidersHorizontal, X, Trash2, Calendar, User, Receipt } from 'lucide-react';
import { getExpenses, deleteExpense, getUserPreferences } from '@/actions/expense';
import { unwrap, unwrapOr, messageOf } from '@/lib/action-result';
import { CategoryIcon, PaymentMethodIcon } from '@/components/ui/Icons';
import { formatCurrency, formatCompactCurrency, getCategoryById, CATEGORIES, PAYMENT_METHODS } from '@/lib/constants';
import { format } from 'date-fns';
import type { ITransaction } from '@/types';
import { toast } from 'sonner';
import DailyCalendar, { DateRange } from '@/components/dashboard/DailyCalendar';
import TransactionDetailModal from '@/components/expense/TransactionDetailModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';

export default function HistoryPage() {
  const [expenses, setExpenses] = useState<ITransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filterCategory, setFilterCategory] = useState('');
  const [filterPayment, setFilterPayment] = useState('');
  const [filterPerson, setFilterPerson] = useState('');
  const [peopleList, setPeopleList] = useState<string[]>([]);
  const [selectedTransaction, setSelectedTransaction] = useState<ITransaction | null>(null);
  
  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  
  // Pagination & Infinite scroll
  // A ref, not state: the page number is only read when the next batch is
  // requested, so storing it in state would re-render the whole list for
  // nothing — and reset it from inside an effect.
  const pageRef = useRef(1);
  const [hasMore, setHasMore] = useState(true);
  const observerTarget = useRef<HTMLDivElement | null>(null);

  // Calendar toggle & selection
  const [showCalendar, setShowCalendar] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange>({ from: null, to: null });

  // Load people list for filter
  useEffect(() => {
    async function loadPeople() {
      try {
        const prefs = unwrapOr(await getUserPreferences(), null) as {
          frequentPeople?: string[];
        } | null;
        if (prefs?.frequentPeople) {
          setPeopleList(prefs.frequentPeople);
        }
      } catch (e) {
        console.error(e);
      }
    }
    loadPeople();
  }, []);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 500);
    return () => clearTimeout(handler);
  }, [search]);

  const loadExpenses = useCallback(async (pageNum = 1, append = false) => {
    setLoading(true);
    try {
      const limit = 20;
      const skip = (pageNum - 1) * limit;

      let dateFrom: string | undefined = undefined;
      let dateTo: string | undefined = undefined;
      if (dateRange.from) {
        const start = new Date(dateRange.from);
        start.setHours(0, 0, 0, 0);
        const end = dateRange.to ? new Date(dateRange.to) : new Date(dateRange.from);
        end.setHours(23, 59, 59, 999);
        dateFrom = start.toISOString();
        dateTo = end.toISOString();
      }

      const data = await getExpenses({
        category: filterCategory || undefined,
        paymentMethod: filterPayment || undefined,
        person: filterPerson || undefined,
        search: debouncedSearch || undefined,
        dateFrom,
        dateTo,
        limit,
        skip,
      }).then((result) => unwrapOr(result, []) as unknown as ITransaction[]);

      if (data.length < limit) {
        setHasMore(false);
      } else {
        setHasMore(true);
      }

      if (append) {
        setExpenses(prev => [...prev, ...data]);
      } else {
        setExpenses(data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [filterCategory, filterPayment, filterPerson, debouncedSearch, dateRange]);

  // Reset to the first page and reload whenever the filters change.
  useEffect(() => {
    pageRef.current = 1;
    // Fetch-on-mount: every setState in this loader happens after an await,
    // so it cannot cascade renders the way the rule guards against.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadExpenses(1, false);
  }, [loadExpenses]);

  // Infinite scroll observer setup
  useEffect(() => {
    if (!hasMore || loading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          pageRef.current += 1;
          loadExpenses(pageRef.current, true);
        }
      },
      { threshold: 0.5 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, loading, loadExpenses]);

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      unwrap(await deleteExpense(deleteTarget));
      setExpenses(prev => prev.filter(e => e._id !== deleteTarget));
      toast.success('Deleted');
    } catch (error) {
      toast.error(messageOf(error, 'Failed to delete'));
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const clearFilters = () => {
    setFilterCategory('');
    setFilterPayment('');
    setFilterPerson('');
    setSearch('');
    setDateRange({ from: null, to: null });
  };

  const hasFilters = filterCategory || filterPayment || filterPerson || dateRange.from || dateRange.to || search;

  // Named in the confirmation so the user can see which row they are about to
  // destroy, rather than a generic "Delete Transaction?".
  const pendingDelete = deleteTarget ? expenses.find((e) => e._id === deleteTarget) : undefined;

  return (
    <div className="page-content space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <h1 className="text-2xl font-bold">history</h1>
        <div className="flex gap-2">
          {/* Calendar Toggle Button */}
          <button
            onClick={() => setShowCalendar(!showCalendar)}
            aria-label="Toggle calendar"
            aria-expanded={showCalendar}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              showCalendar ? 'bg-foreground text-background' : 'bg-secondary hover:bg-muted'
            }`}
          >
            <Calendar size={18} />
          </button>
          {/* Filters Toggle Button */}
          <button
            id="toggle-filters"
            onClick={() => setShowFilters(!showFilters)}
            aria-label="Toggle filters"
            aria-expanded={showFilters}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
              showFilters || hasFilters ? 'bg-foreground text-background' : 'bg-secondary hover:bg-muted'
            }`}
          >
            <SlidersHorizontal size={18} />
          </button>
        </div>
      </motion.div>

      {/* Calendar view */}
      <AnimatePresence>
        {showCalendar && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden glass-card rounded-3xl p-2"
          >
            <DailyCalendar
              dateRange={dateRange}
              onRangeChange={(r) => { setDateRange(r); }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input
            id="history-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="search transactions..."
            aria-label="Search transactions"
            className="w-full h-12 pl-12 pr-4 rounded-2xl border border-border/60 bg-secondary/40 focus:bg-background focus:border-foreground/30 transition-all text-sm outline-none shadow-sm"
          />
        </div>
      </div>

      {/* Filters Panel */}
      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="glass-card p-5 rounded-3xl space-y-4">
              {/* Category Filter */}
              <div role="group" aria-labelledby="filter-group-category">
                <span id="filter-group-category" className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-1.5 block">category</span>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  <button
                    onClick={() => setFilterCategory('')}
                    aria-pressed={!filterCategory}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold border flex-shrink-0 cursor-pointer ${
                      !filterCategory ? 'bg-foreground text-background border-foreground' : 'bg-background hover:bg-secondary border-border/60 text-foreground'
                    }`}
                  >
                    ALL
                  </button>
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setFilterCategory(cat.id)}
                      aria-pressed={filterCategory === cat.id}
                      className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold border flex-shrink-0 flex items-center gap-1.5 cursor-pointer ${
                        filterCategory === cat.id ? 'bg-foreground text-background border-foreground' : 'bg-background hover:bg-secondary border-border/60 text-foreground'
                      }`}
                    >
                      <CategoryIcon id={cat.id} showBadge className="w-5 h-5 p-1 shrink-0" size={12} /> <span>{cat.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Person-wise Filter */}
              {peopleList.length > 0 && (
                <div role="group" aria-labelledby="filter-group-person">
                  <span id="filter-group-person" className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-1.5 block">person / recipient</span>
                  <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                    <button
                      onClick={() => setFilterPerson('')}
                      aria-pressed={!filterPerson}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold flex-shrink-0 cursor-pointer ${
                        !filterPerson ? 'bg-foreground text-background' : 'bg-background hover:bg-muted'
                      }`}
                    >
                      ALL
                    </button>
                    {peopleList.map(person => (
                      <button
                        key={person}
                        onClick={() => setFilterPerson(person)}
                        aria-pressed={filterPerson === person}
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold flex-shrink-0 cursor-pointer ${
                          filterPerson === person ? 'bg-foreground text-background' : 'bg-background hover:bg-muted'
                        }`}
                      >
                        <User className="w-3.5 h-3.5 inline mr-1" /> {person}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Payment Method Filter */}
              <div role="group" aria-labelledby="filter-group-payment">
                <span id="filter-group-payment" className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider mb-1.5 block">payment method</span>
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                  <button
                    onClick={() => setFilterPayment('')}
                    aria-pressed={!filterPayment}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold flex-shrink-0 cursor-pointer ${
                      !filterPayment ? 'bg-foreground text-background' : 'bg-background hover:bg-muted'
                    }`}
                  >
                    ALL
                  </button>
                  {PAYMENT_METHODS.map(pm => (
                    <button
                      key={pm.id}
                      onClick={() => setFilterPayment(pm.id)}
                      aria-pressed={filterPayment === pm.id}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold flex-shrink-0 flex items-center gap-1.5 cursor-pointer ${
                        filterPayment === pm.id ? 'bg-foreground text-background' : 'bg-background hover:bg-secondary border-border/60 text-foreground'
                      }`}
                    >
                      <PaymentMethodIcon id={pm.id} showBadge className="w-5 h-5 p-1 shrink-0" size={12} /> <span>{pm.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {hasFilters && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-1 text-xs text-red-500 font-bold hover:underline cursor-pointer"
                >
                  <X size={12} /> CLEAR ALL FILTERS
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Results */}
      <div className="stagger-children space-y-0.5">
        {expenses.map((tx) => {
          const category = getCategoryById(tx.category);
          const isGroupSplit = !!tx.groupId;
          const groupLabel = isGroupSplit ? `Group: ${tx.groupName}` : '';
          return (
            <div key={tx._id} className="transaction-item group">
              <button
                onClick={() => setSelectedTransaction(tx)}
                className="flex items-center gap-3 flex-1 min-w-0 text-left cursor-pointer"
              >
                <CategoryIcon id={category.id} showBadge className="w-10 h-10 shrink-0 p-2.5" size={20} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{tx.title}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {tx.merchant || tx.paidTo || category.name} {groupLabel && `· ${groupLabel}`} · {format(new Date(tx.date), 'MMM d')}
                  </p>
                </div>
              </button>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tabular-nums">
                  -{formatCompactCurrency(tx.amount)}
                </span>
                {!isGroupSplit && (
                  <button
                    onClick={() => setDeleteTarget(tx._id)}
                    aria-label="Delete transaction"
                    className="transition-colors p-1.5 cursor-pointer text-muted-foreground hover:text-destructive hover:bg-secondary/80 rounded-lg shrink-0 flex items-center justify-center"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {expenses.length === 0 && loading && (
          <div className="space-y-0.5 animate-pulse w-full">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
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
        )}

        {expenses.length === 0 && !loading && (
          <div className="text-center py-16">
            <div className="flex justify-center mb-3">
              <Receipt size={40} className="text-muted-foreground/40" />
            </div>
            <p className="text-sm text-muted-foreground font-medium">no transactions found</p>
          </div>
        )}

        {/* Load More Trigger (Infinite Scroll Target) */}
        {hasMore && (
          <div ref={observerTarget} className="flex justify-center py-8">
            <div className="w-5 h-5 border-2 border-muted-foreground/30 border-t-foreground rounded-full animate-spin" />
          </div>
        )}
      </div>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        busy={deleting}
        title="Delete transaction?"
        confirmLabel="Delete"
        description={
          pendingDelete ? (
            <>
              <span className="block font-semibold text-foreground">
                {pendingDelete.title} · {formatCurrency(pendingDelete.amount)}
              </span>
              <span className="block mt-1">
                {format(new Date(pendingDelete.date), 'EEEE, MMMM d, yyyy')}
              </span>
              <span className="block mt-2">This cannot be undone.</span>
            </>
          ) : (
            'This action cannot be undone. The transaction will be permanently removed.'
          )
        }
      />

      {/* Transaction Detail Modal */}
      <TransactionDetailModal
        transaction={selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
      />
    </div>
  );
}
