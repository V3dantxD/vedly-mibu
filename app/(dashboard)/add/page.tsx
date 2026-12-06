'use client';

import { useState, useCallback, useEffect, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ArrowLeft, Repeat } from 'lucide-react';
import { createExpense, updateExpense, getExpenseById, getUserPreferences } from '@/actions/expense';
import { unwrap, unwrapOr, messageOf } from '@/lib/action-result';
import { formatCurrency } from '@/lib/constants';
import { toast } from 'sonner';
import { CategoryIcon } from '@/components/ui/Icons';
import { useRouter, useSearchParams } from 'next/navigation';
import { format, addDays, subDays } from 'date-fns';
import ExpenseDetails from '@/components/expense/ExpenseDetails';

import AddExpenseLoading from './loading';

type Step = 'amount' | 'details';

export default function AddExpensePage() {
  return (
    <Suspense fallback={<AddExpenseLoading />}>
      <AddExpensePageContent />
    </Suspense>
  );
}

function AddExpensePageContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dateParam = searchParams.get('date');
  const editId = searchParams.get('edit');

  // Both derived straight from the URL — no effect needed, and no render pass
  // where the page claims to be in "add" mode before switching to "edit".
  const isEditMode = Boolean(editId);

  const [step, setStep] = useState<Step>('amount');
  const [amount, setAmount] = useState('0');
  const [selectedDate, setSelectedDate] = useState(() => {
    if (dateParam && !editId) {
      const parsed = new Date(dateParam);
      if (!isNaN(parsed.getTime())) return parsed;
    }
    return new Date();
  });
  const [merchant, setMerchant] = useState('');
  const [saving, setSaving] = useState(false);
  const [editLoading, setEditLoading] = useState(Boolean(editId));
  // The amount field shows raw digits while it has focus and formatted currency
  // when it doesn't. Formatting as you type means fighting the caret every time
  // a thousands separator appears; this keeps the polished ₹1,23,456.00 display
  // for the resting state and gets out of the way while typing.
  const [amountFocused, setAmountFocused] = useState(false);

  // Details state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('food');
  const [paidTo, setPaidTo] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('google_pay');
  const [card, setCard] = useState('');
  const [notes, setNotes] = useState('');

  // Recurring expense state
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState<string>('monthly');

  // Load edit data if editing
  useEffect(() => {
    if (editId) {
      async function loadExpense() {
        try {
          const expense = unwrap(await getExpenseById(editId!)) as {
            amount: number;
            date: string;
            title: string;
            category: string;
            paidTo?: string;
            merchant?: string;
            paymentMethod: string;
            card?: string;
            notes?: string;
            isRecurring?: boolean;
            recurringFrequency?: string | null;
          };
          setAmount(String(expense.amount));
          setSelectedDate(new Date(expense.date));
          setTitle(expense.title);
          setCategory(expense.category);
          setPaidTo(expense.paidTo || '');
          setMerchant(expense.merchant || '');
          setPaymentMethod(expense.paymentMethod);
          setCard(expense.card || '');
          setNotes(expense.notes || '');
          setIsRecurring(expense.isRecurring || false);
          setRecurringFrequency(expense.recurringFrequency || 'monthly');
          setStep('details');
        } catch (error) {
          toast.error(messageOf(error, 'Failed to load expense'));
          router.back();
        } finally {
          setEditLoading(false);
        }
      }
      loadExpense();
    }
  }, [editId, router]);

  useEffect(() => {
    if (!editId) {
      async function loadPreferences() {
        try {
          const prefs = unwrapOr(await getUserPreferences(), null) as {
            defaultPaymentMethod?: string;
          } | null;
          if (prefs?.defaultPaymentMethod) {
            setPaymentMethod(prefs.defaultPaymentMethod);
          }
        } catch (e) {
          console.error('Failed to load user preferences', e);
        }
      }
      loadPreferences();
    }
  }, [editId]);

  // Generate day pills for date selector (relative to selectedDate)
  const days = [];
  const centerDate = selectedDate || new Date();
  for (let i = -2; i <= 2; i++) {
    const d = i >= 0 ? addDays(centerDate, i) : subDays(centerDate, Math.abs(i));
    days.push(d);
  }

  const handleNumpadPress = useCallback((val: string) => {
    if (val === 'backspace') {
      setAmount(prev => {
        if (prev.length <= 1) return '0';
        return prev.slice(0, -1);
      });
    } else if (val === '.') {
      if (!amount.includes('.')) {
        setAmount(prev => prev + '.');
      }
    } else if (val === 'confirm') {
      if (parseFloat(amount) > 0) {
        setStep('details');
      }
    } else {
      setAmount(prev => {
        if (prev === '0' && val !== '.') return val;
        // Max 2 decimal places
        if (prev.includes('.') && prev.split('.')[1].length >= 2) return prev;
        return prev + val;
      });
    }
  }, [amount]);

  // Typed input has to end up in exactly the same shape the numpad produces, or
  // the two entry paths disagree: digits and at most one dot, at most two
  // decimal places, no leading zeros, never empty.
  const handleAmountTyped = useCallback((raw: string) => {
    let cleaned = raw.replace(/[^\d.]/g, '');
    const firstDot = cleaned.indexOf('.');
    if (firstDot !== -1) {
      cleaned =
        cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '');
      const [whole, decimals] = cleaned.split('.');
      cleaned = `${whole}.${decimals.slice(0, 2)}`;
    }
    if (cleaned === '' || cleaned === '.') {
      setAmount('0');
      return;
    }
    // "007" -> "7", but keep the zero in "0.5".
    cleaned = cleaned.replace(/^0+(?=\d)/, '');
    setAmount(cleaned);
  }, []);

  const handleSave = async () => {
    const amountNum = parseFloat(amount);
    if (!amountNum || amountNum <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (!title.trim()) {
      toast.error('Title / Reason is compulsory');
      return;
    }



    setSaving(true);
    try {
      const expenseData = {
        amount: amountNum,
        title: title.trim(),
        category,
        paidTo: paidTo.trim(),
        reason: title.trim(),
        merchant: merchant.trim(),
        paymentMethod,
        card,
        date: selectedDate.toISOString(),
        notes,
        isRecurring,
        recurringFrequency: isRecurring ? recurringFrequency : undefined,
      };

      if (isEditMode && editId) {
        unwrap(await updateExpense(editId, expenseData));
        toast.success('Transaction updated!');
      } else {
        unwrap(await createExpense(expenseData));
        toast.success('Expense added!');
      }
      router.push('/');
    } catch (error) {
      toast.error(
        messageOf(error, isEditMode ? 'Failed to update. Try again.' : 'Failed to save. Try again.')
      );
      console.error(error);
    } finally {
      setSaving(false);
    }
  };

  if (editLoading) {
    return <AddExpenseLoading />;
  }

  return (
    <div className="page-content max-w-4xl w-full flex flex-col min-h-[calc(100vh-120px)] justify-center items-center">
      <AnimatePresence mode="wait">
        {step === 'amount' ? (
          <motion.div
            key="amount"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16 w-full max-w-3xl mx-auto"
          >
            {/* Left Column: Header, Amount, Date, Merchant */}
            <div className="flex-1 w-full flex flex-col justify-center max-w-sm">
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <button
                  id="cancel-add-expense"
                  type="button"
                  onClick={() => router.back()}
                  className="w-10 h-10 rounded-full bg-secondary hover:bg-muted flex items-center justify-center text-foreground cursor-pointer transition-colors border border-border/40"
                  aria-label="Go back"
                >
                  <ArrowLeft size={18} />
                </button>
                <h1 className="text-xs font-black uppercase tracking-wider text-muted-foreground">
                  {isEditMode ? 'edit' : 'add'} expense
                </h1>
                <div className="w-10" />
              </div>

              {/* Date Selector */}
              <div role="group" aria-label="Transaction date" className="flex items-center justify-center gap-2 mb-3 overflow-x-auto no-scrollbar py-1 w-full">
                {days.map((d, i) => {
                  const isActive = format(d, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setSelectedDate(d)}
                      aria-pressed={isActive}
                      aria-label={format(d, 'EEEE, MMMM d, yyyy')}
                      className={`day-pill min-w-[56px] border border-transparent transition-all duration-200 cursor-pointer ${
                        isActive 
                          ? 'active bg-foreground text-background shadow-md shadow-foreground/10' 
                          : 'bg-secondary/60 hover:bg-secondary text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <span className="text-base font-extrabold">{format(d, 'd')}</span>
                      <span className="text-[9px] uppercase tracking-wider font-bold opacity-80">{format(d, 'EEE')}</span>
                    </button>
                  );
                })}
              </div>

              {/* The pills only reach two days either side, which is useless for
                  backfilling last month's receipts. */}
              <div className="flex items-center justify-center mb-8">
                <label htmlFor="exact-date" className="sr-only">Pick an exact date</label>
                <input
                  id="exact-date"
                  type="date"
                  value={format(selectedDate, 'yyyy-MM-dd')}
                  max={format(new Date(), 'yyyy-MM-dd')}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    // Parsed as local midnight; new Date('2026-08-04') would be
                    // UTC and can land on the previous day east of Greenwich.
                    const [y, m, d] = e.target.value.split('-').map(Number);
                    const picked = new Date(y, m - 1, d);
                    if (!isNaN(picked.getTime())) setSelectedDate(picked);
                  }}
                  className="h-8 px-3 rounded-full bg-secondary/40 border border-border/40 text-[11px] font-bold text-muted-foreground hover:text-foreground hover:bg-secondary/80 outline-none cursor-pointer transition-all"
                />
              </div>

              {/* Amount — a real input, so the page is usable with a keyboard
                  and announces itself to a screen reader. The numpad below
                  writes to the same state. */}
              <div className="text-center mb-6">
                <label htmlFor="amount-input" className="text-xs text-muted-foreground uppercase tracking-widest font-black block mb-1">
                  amount
                </label>
                {(() => {
                  const displayed = amountFocused ? amount : formatCurrency(parseFloat(amount) || 0);
                  const getAmountFontSize = (len: number) => {
                    if (len > 15) return 'text-3xl md:text-4xl';
                    if (len > 12) return 'text-4xl md:text-5xl';
                    return 'text-5xl md:text-6xl';
                  };
                  return (
                    <input
                      id="amount-input"
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      enterKeyHint="next"
                      value={displayed}
                      onFocus={(e) => {
                        setAmountFocused(true);
                        // Select-all so the first keystroke replaces the
                        // placeholder 0 instead of making it "05".
                        requestAnimationFrame(() => e.target.select());
                      }}
                      onBlur={() => setAmountFocused(false)}
                      onChange={(e) => handleAmountTyped(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && parseFloat(amount) > 0) {
                          e.preventDefault();
                          setStep('details');
                        }
                      }}
                      className={`${getAmountFontSize(displayed.length)} w-full bg-transparent text-center font-black tracking-tight text-foreground tabular-nums outline-none border-b-2 border-transparent focus:border-border transition-colors`}
                    />
                  );
                })()}
              </div>

              {/* Merchant Input */}
              <div className="flex justify-center mb-6">
                <div className="relative w-full max-w-[240px]">
                  <div aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 flex items-center justify-center">
                    <CategoryIcon id={category} className="w-3.5 h-3.5 text-muted-foreground" />
                  </div>
                  <label htmlFor="quick-merchant" className="sr-only">Merchant</label>
                  <input
                    id="quick-merchant"
                    type="text"
                    placeholder="add merchant..."
                    value={merchant}
                    onChange={e => setMerchant(e.target.value)}
                    className="w-full text-center text-xs font-bold text-foreground bg-secondary/40 border border-border/40 rounded-full py-1.5 pl-8 pr-8 outline-none placeholder:text-muted-foreground/50 hover:bg-secondary/80 focus:bg-secondary focus:border-border transition-all"
                  />
                  {merchant && (
                    <button
                      type="button"
                      onClick={() => setMerchant('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer flex items-center justify-center"
                      aria-label="Clear merchant"
                    >
                      <X size={12} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Numpad */}
            <div className="flex-1 w-full max-w-sm flex flex-col justify-center">
              <div className="space-y-4 w-full">
                <div role="group" aria-label="Amount keypad" className="grid grid-cols-3 gap-3">
                  {['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'backspace'].map((key) => {
                    const isBackspace = key === 'backspace';
                    return (
                      <button
                        key={key}
                        id={`numpad-${key}`}
                        type="button"
                        // No onKeyDown: a native <button> already fires click on
                        // both Enter and Space, and the old handler duplicated it.
                        onClick={() => handleNumpadPress(key)}
                        className="numpad-btn w-14 h-14 justify-self-center bg-secondary/80 hover:bg-secondary active:bg-foreground active:text-background rounded-full flex items-center justify-center text-lg font-extrabold select-none transition-all duration-100 cursor-pointer border border-border/40"
                        aria-label={isBackspace ? 'Delete last digit' : key === '.' ? 'Decimal point' : key}
                      >
                        {isBackspace ? (
                          <span aria-hidden="true" className="text-sm font-bold">⌫</span>
                        ) : (
                          key
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Full width Continue Button */}
                <button
                  id="numpad-confirm"
                  type="button"
                  onClick={() => handleNumpadPress('confirm')}
                  disabled={parseFloat(amount) <= 0}
                  className="w-full h-13 rounded-2xl bg-foreground text-background font-bold text-sm flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-30 active:scale-[0.98] transition-all shadow-lg shadow-foreground/5 cursor-pointer"
                >
                  continue
                </button>
              </div>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="details"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="w-full flex flex-col"
          >
            {/* Back button + Header */}
            <div className="flex items-center gap-4 mb-6">
              <button
                id="back-to-amount"
                type="button"
                onClick={() => setStep('amount')}
                className="w-10 h-10 rounded-full bg-secondary hover:bg-muted flex items-center justify-center text-foreground transition-colors cursor-pointer"
                aria-label="Back to amount"
              >
                <ArrowLeft size={18} />
              </button>
              <div>
                <p className="text-[10px] text-muted-foreground font-black uppercase tracking-wider">
                  {isEditMode ? 'edit' : 'expense'} details · {format(selectedDate, 'MMM d')}
                </p>
                <p className="text-2xl font-black text-foreground">{formatCurrency(parseFloat(amount))}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto no-scrollbar mb-6">
              <ExpenseDetails
                title={title}
                setTitle={setTitle}
                category={category}
                setCategory={setCategory}
                paidTo={paidTo}
                setPaidTo={setPaidTo}
                merchant={merchant}
                setMerchant={setMerchant}
                paymentMethod={paymentMethod}
                setPaymentMethod={setPaymentMethod}
                card={card}
                setCard={setCard}
                notes={notes}
                setNotes={setNotes}
              />

              {/* Recurring Expense Toggle */}
              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={isRecurring}
                  onClick={() => setIsRecurring(!isRecurring)}
                  className="w-full flex items-center justify-between p-4 rounded-2xl bg-secondary/60 hover:bg-secondary border border-border/40 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors ${
                      isRecurring ? 'bg-foreground text-background' : 'bg-background text-foreground border border-border/40'
                    }`}>
                      <Repeat size={14} aria-hidden="true" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-semibold text-foreground">Recurring</p>
                      <p className="text-[10px] text-muted-foreground">Auto-repeat this expense</p>
                    </div>
                  </div>
                  <div aria-hidden="true" className={`w-10 h-5.5 rounded-full transition-all duration-300 relative ${isRecurring ? 'bg-foreground' : 'bg-border'}`}>
                    <div className={`absolute top-0.5 w-4.5 h-4.5 rounded-full bg-background transition-all duration-300 shadow-sm ${
                      isRecurring ? 'left-[19px]' : 'left-0.5'
                    }`} />
                  </div>
                </button>

                {isRecurring && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div role="group" aria-label="Repeat frequency" className="flex gap-2 p-1.5 rounded-2xl bg-secondary/30 border border-border/40">
                      {['daily', 'weekly', 'monthly', 'yearly'].map((freq) => (
                        <button
                          key={freq}
                          type="button"
                          aria-pressed={recurringFrequency === freq}
                          onClick={() => setRecurringFrequency(freq)}
                          className={`flex-1 py-2 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                            recurringFrequency === freq
                              ? 'bg-foreground text-background shadow-sm'
                              : 'text-muted-foreground hover:text-foreground hover:bg-secondary'
                          }`}
                        >
                          {freq}
                        </button>
                      ))}
                    </div>
                    {/* Dynamic helper text showing the custom date selection behavior */}
                    <p className="text-[10px] text-muted-foreground mt-2 px-1 text-center font-medium">
                      First auto-cycle starts on{' '}
                      <span className="text-foreground font-semibold">
                        {(() => {
                          const next = new Date(selectedDate);
                          if (recurringFrequency === 'daily') next.setDate(next.getDate() + 1);
                          else if (recurringFrequency === 'weekly') next.setDate(next.getDate() + 7);
                          else if (recurringFrequency === 'monthly') next.setMonth(next.getMonth() + 1);
                          else if (recurringFrequency === 'yearly') next.setFullYear(next.getFullYear() + 1);
                          return format(next, 'EEEE, MMMM d, yyyy');
                        })()}
                      </span>
                    </p>
                  </motion.div>
                )}
              </div>
            </div>

            {/* Save Button */}
            <div className="pb-6">
              <button
                id="save-expense"
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="w-full h-13 rounded-2xl bg-foreground text-background font-bold text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50 shadow-lg shadow-foreground/5 cursor-pointer"
              >
                {saving ? (
                  <>
                    <span aria-hidden="true" className="w-5 h-5 border-2 border-background/30 border-t-background rounded-full animate-spin" />
                    <span className="sr-only">{isEditMode ? 'Updating' : 'Saving'}…</span>
                  </>
                ) : (
                  isEditMode ? 'update' : 'save expense'
                )}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
