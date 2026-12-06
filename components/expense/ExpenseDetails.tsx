'use client';

import { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { CATEGORIES, PAYMENT_METHODS } from '@/lib/constants';
import { getSuggestions } from '@/actions/expense';
import { unwrapOr } from '@/lib/action-result';
import { CategoryIcon, PaymentMethodIcon } from '@/components/ui/Icons';

interface ExpenseDetailsProps {
  title: string;
  setTitle: (v: string) => void;
  category: string;
  setCategory: (v: string) => void;
  paidTo: string;
  setPaidTo: (v: string) => void;
  merchant: string;
  setMerchant: (v: string) => void;
  paymentMethod: string;
  setPaymentMethod: (v: string) => void;
  card: string;
  setCard: (v: string) => void;
  notes: string;
  setNotes: (v: string) => void;
}

export default function ExpenseDetails({
  title, setTitle,
  category, setCategory,
  paidTo, setPaidTo,
  merchant, setMerchant,
  paymentMethod, setPaymentMethod,
  card, setCard,
  notes, setNotes,
}: ExpenseDetailsProps) {
  const [suggestions, setSuggestions] = useState<{ field: string; items: string[] }>({ field: '', items: [] });
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  const handleSuggestField = async (field: string, value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    
    if (!value || value.length < 1) {
      setSuggestions({ field: '', items: [] });
      return;
    }

    debounceRef.current = setTimeout(async () => {
      try {
        const items = unwrapOr(await getSuggestions(field, value), []);
        setSuggestions({ field, items });
      } catch {
        setSuggestions({ field: '', items: [] });
      }
    }, 300);
  };

  return (
    <div className="space-y-5">
      {/* Title / Reason with suggestions */}
      <div className="relative">
        <InputField
          id="expense-title"
          label="Title / Reason"
          required
          value={title}
          onChange={(v) => { setTitle(v); handleSuggestField('reason', v); }}
          placeholder="e.g. Dinner, Uber, Rent"
        />
        <SuggestionDropdown
          show={suggestions.field === 'reason' && suggestions.items.length > 0}
          items={suggestions.items}
          onSelect={(v) => { setTitle(v); setSuggestions({ field: '', items: [] }); }}
        />
      </div>

      {/* Category Picker (direct buttons) */}
      <div className="space-y-1.5" role="group" aria-labelledby="field-category">
        <span id="field-category" className="block text-[10px] text-muted-foreground uppercase font-bold tracking-wider px-1">Category</span>
        <div className="grid grid-cols-4 gap-2 p-1.5 rounded-2xl bg-secondary/30 border border-border/40 mt-1">
          {CATEGORIES.map((cat) => {
            const isSelected = category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setCategory(cat.id)}
                className={`flex flex-col items-center gap-1.5 p-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isSelected 
                    ? 'bg-foreground text-background shadow-md' 
                    : 'bg-background hover:bg-secondary border border-border/30 hover:border-border/80'
                }`}
              >
                <CategoryIcon id={cat.id} showBadge className="w-8 h-8 p-1.5 shrink-0" size={16} />
                <span className="truncate w-full text-center text-[10px]">{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Paid To */}
      <div className="relative">
        <InputField
          id="expense-paid-to"
          label="Paid To (person / recipient)"
          value={paidTo}
          onChange={(v) => { setPaidTo(v); handleSuggestField('person', v); }}
          placeholder="e.g. Rahul, Priya"
        />
        <SuggestionDropdown
          show={suggestions.field === 'person' && suggestions.items.length > 0}
          items={suggestions.items}
          onSelect={(v) => { setPaidTo(v); setSuggestions({ field: '', items: [] }); }}
        />
      </div>

      {/* Merchant */}
      <div className="relative">
        <InputField
          id="expense-merchant"
          label="Merchant / Store"
          value={merchant}
          onChange={(v) => { setMerchant(v); handleSuggestField('merchant', v); }}
          placeholder="e.g. Swiggy, Amazon, Shell"
        />
        <SuggestionDropdown
          show={suggestions.field === 'merchant' && suggestions.items.length > 0}
          items={suggestions.items}
          onSelect={(v) => { setMerchant(v); setSuggestions({ field: '', items: [] }); }}
        />
      </div>

      {/* Payment Method Picker (direct buttons) */}
      <div className="space-y-1.5" role="group" aria-labelledby="field-payment-method">
        <span id="field-payment-method" className="block text-[10px] text-muted-foreground uppercase font-bold tracking-wider px-1">Payment Method</span>
        <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-secondary/30 border border-border/40 mt-1">
          {PAYMENT_METHODS.map((pm) => {
            const isSelected = paymentMethod === pm.id;
            return (
              <button
                key={pm.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setPaymentMethod(pm.id)}
                className={`flex items-center gap-2.5 p-3 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isSelected 
                    ? 'bg-foreground text-background shadow-md' 
                    : 'bg-background hover:bg-secondary border border-border/30 hover:border-border/80'
                }`}
              >
                <PaymentMethodIcon id={pm.id} showBadge className="w-7 h-7 p-1.5 shrink-0" size={14} />
                <span>{pm.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Card Name */}
      <InputField
        id="expense-card"
        label="Card / Account Name (optional)"
        value={card}
        onChange={setCard}
        placeholder="e.g. Visa, HDFC Bank"
      />

      {/* Notes */}
      <div className="space-y-1.5">
        <label htmlFor="expense-notes" className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider px-1">Notes</label>
        <textarea
          id="expense-notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Add any description or reminders..."
          rows={3}
          className="w-full px-4 py-3 rounded-2xl bg-secondary/40 border border-border/40 text-sm text-foreground placeholder:text-muted-foreground/45 outline-none resize-none transition-all hover:bg-secondary/60 focus:bg-secondary focus:border-border focus:ring-4 focus:ring-foreground/[0.03]"
        />
      </div>
    </div>
  );
}

// --- Reusable Input ---
function InputField({
  id, label, value, onChange, placeholder, required = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider px-1 flex items-center justify-between">
        <span>{label}</span>
        {required && <span className="text-[9px] lowercase font-semibold text-muted-foreground/60">(compulsory)</span>}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-required={required || undefined}
        className="w-full h-12 px-4 rounded-2xl bg-secondary/40 border border-border/40 text-sm text-foreground placeholder:text-muted-foreground/45 outline-none transition-all hover:bg-secondary/60 focus:bg-secondary focus:border-border focus:ring-4 focus:ring-foreground/[0.03]"
      />
    </div>
  );
}

// --- Suggestion Dropdown ---
function SuggestionDropdown({
  show, items, onSelect,
}: {
  show: boolean;
  items: string[];
  onSelect: (v: string) => void;
}) {
  if (!show) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      className="absolute z-10 left-0 right-0 mt-1 bg-background border border-border rounded-2xl shadow-xl overflow-hidden divide-y divide-border/60"
    >
      {/* Without this, the list appears silently — a screen reader user typing
          in the field above has no idea suggestions arrived. */}
      <span role="status" aria-live="polite" className="sr-only">
        {items.length} suggestion{items.length === 1 ? '' : 's'} available
      </span>
      {items.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onSelect(item)}
          className="w-full px-4 py-2.5 text-xs font-bold text-left hover:bg-secondary transition-colors cursor-pointer"
        >
          {item}
        </button>
      ))}
    </motion.div>
  );
}
