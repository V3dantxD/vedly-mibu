// ============================================
// App Constants
// ============================================

export const APP_NAME = 'mibu';
export const APP_TAGLINE = 'your minimal budgeting app';

// --- Categories ---
export const CATEGORIES = [
  { id: 'food', name: 'Food', icon: '🍔', color: '#FF6B6B' },
  { id: 'coffee', name: 'Coffee', icon: '☕', color: '#D4A574' },
  { id: 'transport', name: 'Transport', icon: '🚗', color: '#4ECDC4' },
  { id: 'commute', name: 'Commute', icon: '🚌', color: '#45B7D1' },
  { id: 'shopping', name: 'Shopping', icon: '🛒', color: '#96CEB4' },
  { id: 'entertainment', name: 'Entertainment', icon: '🎬', color: '#DDA0DD' },
  { id: 'health', name: 'Health', icon: '💊', color: '#98D8C8' },
  { id: 'education', name: 'Education', icon: '📚', color: '#F7DC6F' },
  { id: 'bills', name: 'Bills', icon: '📄', color: '#BB8FCE' },
  { id: 'rent', name: 'Rent', icon: '🏠', color: '#85C1E9' },
  { id: 'travel', name: 'Travel', icon: '✈️', color: '#F8C471' },
  { id: 'pet_care', name: 'Pet Care', icon: '🐕', color: '#A3D9A5' },
  { id: 'house_repair', name: 'House Repair', icon: '🔧', color: '#AEB6BF' },
  { id: 'groceries', name: 'Groceries', icon: '🥕', color: '#E59866' },
  { id: 'personal', name: 'Personal', icon: '👤', color: '#D7BDE2' },
  { id: 'gifts', name: 'Gifts', icon: '🎁', color: '#F1948A' },
  { id: 'other', name: 'Other', icon: '📌', color: '#BDC3C7' },
] as const;

// --- Payment Methods ---
export const PAYMENT_METHODS = [
  { id: 'google_pay', name: 'Google Pay', icon: '💳' },
  { id: 'phone_pe', name: 'PhonePe', icon: '📱' },
  { id: 'paytm', name: 'Paytm', icon: '📲' },
  { id: 'cash', name: 'Cash', icon: '💵' },
  { id: 'debit_card', name: 'Debit Card', icon: '💳' },
  { id: 'credit_card', name: 'Credit Card', icon: '💳' },
  { id: 'bank_transfer', name: 'Bank Transfer', icon: '🏦' },
  { id: 'upi', name: 'UPI', icon: '📱' },
] as const;

// --- Currency ---
export const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
] as const;

export const DEFAULT_CURRENCY = 'INR';

// --- Months ---
export const MONTHS_SHORT = [
  'jan', 'feb', 'mar', 'apr', 'may', 'jun',
  'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
] as const;

// --- Navigation ---
export const NAV_ITEMS = [
  { id: 'home', label: 'Home', href: '/', icon: 'LayoutDashboard' },
  { id: 'groups', label: 'Groups', href: '/groups', icon: 'Users' },
  { id: 'add', label: 'Add', href: '/add', icon: 'Plus' },
  { id: 'history', label: 'History', href: '/history', icon: 'CalendarDays' },
  { id: 'profile', label: 'Profile', href: '/profile', icon: 'Settings' },
] as const;

// --- Group Types ---
export const GROUP_TYPES = [
  'Trip', 'Party', 'Event', 'Dinner', 'Rent', 'Other',
] as const;

// --- Helper ---
export function getCategoryById(id: string) {
  return CATEGORIES.find(c => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
}

/**
 * Theme-aware category colour.
 *
 * Returns a CSS custom property reference (see the --cat-* block in
 * globals.css) rather than the raw hex on CATEGORIES, so the value resolves
 * against :root or .dark at paint time. Replaces the hardcoded colorMap in
 * the dashboard, which only covered 5 of these 17 ids — and included
 * 'utilities', which is not a category — leaving 12 categories grey.
 */
export function getCategoryColor(id: string): string {
  const known = CATEGORIES.some(c => c.id === id);
  return known ? `var(--cat-${id})` : 'var(--cat-other)';
}

/** Same colour at low alpha, for icon wells and chips. */
export function getCategoryTint(id: string, percent = 18): string {
  return `color-mix(in oklch, ${getCategoryColor(id)} ${percent}%, transparent)`;
}

export function getPaymentMethodById(id: string) {
  return PAYMENT_METHODS.find(p => p.id === id) || PAYMENT_METHODS[0];
}

export function getCurrencySymbol(code: string = DEFAULT_CURRENCY): string {
  const currency = CURRENCIES.find(c => c.code === code);
  return currency?.symbol || '₹';
}

export function formatCurrency(amount: number, currencyCode: string = DEFAULT_CURRENCY): string {
  const symbol = getCurrencySymbol(currencyCode);
  const absAmount = Math.abs(amount);
  const formatted = absAmount.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${amount < 0 ? '-' : ''}${symbol}${formatted}`;
}

export function formatCompactCurrency(amount: number, currencyCode: string = DEFAULT_CURRENCY): string {
  const symbol = getCurrencySymbol(currencyCode);
  const absAmount = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  let formatted = '';
  if (absAmount >= 10000000) { // 1 Crore
    const value = absAmount / 10000000;
    formatted = `${parseFloat(value.toFixed(2))}Cr`;
  } else if (absAmount >= 100000) { // 1 Lakh
    const value = absAmount / 100000;
    formatted = `${parseFloat(value.toFixed(2))}L`;
  } else if (absAmount >= 1000) { // 1 Thousand
    const value = absAmount / 1000;
    formatted = `${parseFloat(value.toFixed(2))}K`;
  } else {
    formatted = `${parseFloat(absAmount.toFixed(2))}`;
  }

  return `${sign}${symbol}${formatted}`;
}

