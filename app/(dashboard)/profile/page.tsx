'use client';

import { useState, useEffect, useSyncExternalStore } from 'react';
import { motion } from 'framer-motion';
import { 
  LogOut, ChevronRight, Moon, Sun, Download, BarChart3, Settings, 
  Wallet, Globe, Mail, Users, Zap, Calendar, GitBranch, Repeat
} from 'lucide-react';
import { useSession } from 'next-auth/react';
import { signOutAndClearCaches } from '@/lib/sign-out';
import Link from 'next/link';
import { getUserPreferences, updateUserPreferences, exportExpensesToCSV } from '@/actions/expense';
import { unwrap, unwrapOr, messageOf } from '@/lib/action-result';
import { PAYMENT_METHODS, CURRENCIES } from '@/lib/constants';
import { toast } from 'sonner';

/**
 * Dark mode is stored as a class on <html>, applied by the inline script in the
 * root layout before hydration. Subscribing to that DOM state keeps the toggle
 * truthful without an effect that would render the wrong icon on first paint.
 */
function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  return () => observer.disconnect();
}

const readTheme = () => document.documentElement.classList.contains('dark');
const readThemeOnServer = () => false;

export default function ProfilePage() {
  const { data: session } = useSession();
  const isDark = useSyncExternalStore(subscribeToTheme, readTheme, readThemeOnServer);
  const [defaultPayment, setDefaultPayment] = useState('google_pay');
  const [monthlyBudget, setMonthlyBudget] = useState('');
  const [currency, setCurrency] = useState('INR');
  const [emailDigest, setEmailDigest] = useState('none');

  useEffect(() => {
    async function loadPrefs() {
      try {
        const prefs = unwrapOr(await getUserPreferences(), null) as {
          defaultPaymentMethod?: string;
          monthlyBudget?: number;
          currency?: string;
          emailDigest?: 'none' | 'weekly' | 'monthly';
        } | null;
        if (prefs?.defaultPaymentMethod) {
          setDefaultPayment(prefs.defaultPaymentMethod);
        }
        if (prefs?.monthlyBudget) {
          setMonthlyBudget(String(prefs.monthlyBudget));
        }
        if (prefs?.currency) {
          setCurrency(prefs.currency);
        }
        if (prefs?.emailDigest) {
          setEmailDigest(prefs.emailDigest);
        }
      } catch (e) {
        console.error(e);
      }
    }
    loadPrefs();
  }, []);

  const handleDefaultPaymentChange = async (method: string) => {
    try {
      setDefaultPayment(method);
      unwrap(await updateUserPreferences({ defaultPaymentMethod: method }));
      toast.success('Default payment method updated!');
    } catch (error) {
      toast.error(messageOf(error, 'Failed to update settings'));
    }
  };

  const handleBudgetSave = async () => {
    try {
      const budget = parseFloat(monthlyBudget) || 0;
      unwrap(await updateUserPreferences({ monthlyBudget: budget }));
      toast.success(budget > 0 ? 'Monthly budget set!' : 'Monthly budget cleared');
    } catch (error) {
      toast.error(messageOf(error, 'Failed to save budget'));
    }
  };

  const handleCurrencyChange = async (code: string) => {
    try {
      setCurrency(code);
      unwrap(await updateUserPreferences({ currency: code }));
      toast.success('Currency updated!');
    } catch (error) {
      toast.error(messageOf(error, 'Failed to update currency'));
    }
  };

  const handleEmailDigestChange = async (digest: string) => {
    try {
      setEmailDigest(digest);
      unwrap(await updateUserPreferences({ emailDigest: digest }));
      toast.success(digest === 'none' ? 'Email digest disabled' : `${digest} digest enabled!`);
    } catch (error) {
      toast.error(messageOf(error, 'Failed to update email digest'));
    }
  };

  const handleExportData = async () => {
    try {
      const csvContent = unwrap(await exportExpensesToCSV());
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `mibu_expenses_${new Date().toISOString().slice(0, 10)}.csv`);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('CSV report downloaded!');
    } catch (error) {
      toast.error(messageOf(error, 'Failed to export data'));
    }
  };

  const user = session?.user;
  const initials = user?.name
    ?.split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || '?';

  const toggleDarkMode = () => {
    const nextDark = !isDark;
    if (nextDark) {
      document.documentElement.classList.add('dark');
      localStorage.theme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.theme = 'light';
    }
  };

  const handleLogout = async () => {
    await signOutAndClearCaches();
  };

  return (
    <div className="page-content pb-16 max-w-xl space-y-8">
      
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between"
      >
        <div>
          <h1 className="text-2xl font-bold">profile</h1>
          <p className="text-xs text-muted-foreground mt-0.5">manage your account settings</p>
        </div>
      </motion.div>

      {/* User Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.05 }}
        className="relative overflow-hidden p-6 rounded-3xl bg-foreground text-background shadow-xl"
      >
        <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-background/5 blur-2xl pointer-events-none" />
        <div className="absolute -left-8 -bottom-8 w-36 h-36 rounded-full bg-background/5 blur-3xl pointer-events-none" />

        <div className="flex items-center gap-4 relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-background text-foreground flex items-center justify-center text-xl font-black shadow-md shrink-0 select-none">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-xl font-bold tracking-tight truncate">{user?.name || 'User'}</p>
            <p className="text-xs opacity-60 truncate mt-0.5">{user?.email}</p>
          </div>
        </div>
      </motion.div>

      {/* Visual Feature Highlights Hub */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="space-y-3"
      >
        <h2 className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider px-1">major features active</h2>
        <div className="grid grid-cols-2 gap-3">
          
          <div className="p-4 rounded-2xl bg-secondary/50 border border-border/50 space-y-2 relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <div className="w-8 h-8 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
                <Users size={16} />
              </div>
              <span className="text-[8px] bg-purple-500/10 text-purple-600 px-2 py-0.5 rounded-full font-bold uppercase">Multiplayer</span>
            </div>
            <div>
              <h3 className="text-xs font-bold">Group splits</h3>
              <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">Automated settlement ledger</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-secondary/50 border border-border/50 space-y-2 relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <Zap size={16} />
              </div>
              <span className="text-[8px] bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded-full font-bold uppercase">Lightning</span>
            </div>
            <div>
              <h3 className="text-xs font-bold">Instant entry</h3>
              <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">3-second numpad logging</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-secondary/50 border border-border/50 space-y-2 relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <div className="w-8 h-8 rounded-xl bg-rose-500/10 text-rose-600 flex items-center justify-center">
                <Calendar size={16} />
              </div>
              <span className="text-[8px] bg-rose-500/10 text-rose-600 px-2 py-0.5 rounded-full font-bold uppercase">Zen Grid</span>
            </div>
            <div>
              <h3 className="text-xs font-bold">Daily flow</h3>
              <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">Interactive calendar grid</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-secondary/50 border border-border/50 space-y-2 relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <div className="w-8 h-8 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <BarChart3 size={16} />
              </div>
              <span className="text-[8px] bg-blue-500/10 text-blue-600 px-2 py-0.5 rounded-full font-bold uppercase">Analytics</span>
            </div>
            <div>
              <h3 className="text-xs font-bold">Trend tracking</h3>
              <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">Visual charts & categorizing</p>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-secondary/50 border border-border/50 space-y-2 relative overflow-hidden group">
            <div className="flex items-center justify-between">
              <div className="w-8 h-8 rounded-xl bg-violet-500/10 text-violet-600 flex items-center justify-center">
                <Repeat size={16} />
              </div>
              <span className="text-[8px] bg-violet-500/10 text-violet-600 px-2 py-0.5 rounded-full font-bold uppercase">Auto</span>
            </div>
            <div>
              <h3 className="text-xs font-bold">Recurring</h3>
              <p className="text-[10px] text-muted-foreground leading-snug mt-0.5">Auto-scheduled bills</p>
            </div>
          </div>

        </div>
      </motion.div>

      {/* Budget Settings */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="space-y-2"
      >
        <h2 className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider px-1">budget limits</h2>
        <div className="w-full p-4 rounded-2xl bg-secondary/50 border border-border/40">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-xl bg-background flex items-center justify-center text-foreground shadow-sm">
              <Wallet size={16} />
            </div>
            <div className="text-left flex-1">
              <p id="pref-budget-label" className="text-sm font-semibold">monthly budget</p>
              <p id="pref-budget-desc" className="text-xs text-muted-foreground">threshold alerts warning indicator</p>
            </div>
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              inputMode="decimal"
              aria-labelledby="pref-budget-label"
              aria-describedby="pref-budget-desc"
              value={monthlyBudget}
              onChange={(e) => setMonthlyBudget(e.target.value)}
              placeholder="e.g. 50000"
              min="0"
              className="flex-1 h-10 px-3 rounded-xl bg-background border border-border text-sm font-semibold outline-none focus:border-foreground/30 transition-all"
            />
            <button
              type="button"
              onClick={handleBudgetSave}
              className="px-4 h-10 rounded-xl bg-foreground text-background text-xs font-bold hover:opacity-90 transition-all cursor-pointer"
            >
              Save<span className="sr-only"> monthly budget</span>
            </button>
          </div>
        </div>
      </motion.div>

      {/* Preferences Group */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12 }}
        className="space-y-2"
      >
        <h2 className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider px-1">preferences</h2>

        {/* Dark Mode Toggle */}
        <button
          id="dark-mode-toggle"
          onClick={toggleDarkMode}
          className="w-full flex items-center justify-between p-4 rounded-2xl bg-secondary/50 hover:bg-muted transition-all duration-200 border border-border/40 cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-background flex items-center justify-center text-foreground shadow-sm">
              {isDark ? <Moon size={16} /> : <Sun size={16} />}
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold">dark mode</p>
              <p className="text-xs text-muted-foreground">{isDark ? 'enabled' : 'disabled'}</p>
            </div>
          </div>
          <div className={`w-11 h-6 rounded-full transition-all duration-300 relative ${isDark ? 'bg-foreground' : 'bg-border'}`}>
            <div className={`absolute top-0.5 w-5 h-5 rounded-full bg-background transition-all duration-300 shadow-sm ${
              isDark ? 'left-[22px]' : 'left-0.5'
            }`} />
          </div>
        </button>

        {/* Currency Selection */}
        <div className="w-full flex items-center justify-between p-4 rounded-2xl bg-secondary/50 border border-border/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-background flex items-center justify-center text-foreground shadow-sm">
              <Globe size={16} />
            </div>
            <div className="text-left">
              <p id="pref-currency-label" className="text-sm font-semibold">currency</p>
              <p id="pref-currency-desc" className="text-xs text-muted-foreground">display currency formatting</p>
            </div>
          </div>
          <select
            aria-labelledby="pref-currency-label"
            aria-describedby="pref-currency-desc"
            value={currency}
            onChange={(e) => handleCurrencyChange(e.target.value)}
            className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-semibold outline-none focus:border-foreground/30 transition-all cursor-pointer max-w-[130px]"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.symbol} {c.code}
              </option>
            ))}
          </select>
        </div>

        {/* Default Payment */}
        <div className="w-full flex items-center justify-between p-4 rounded-2xl bg-secondary/50 border border-border/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-background flex items-center justify-center text-foreground shadow-sm">
              <Settings size={16} />
            </div>
            <div className="text-left">
              <p id="pref-payment-label" className="text-sm font-semibold">default payment</p>
              <p id="pref-payment-desc" className="text-xs text-muted-foreground">auto-fills new transactions</p>
            </div>
          </div>
          <select
            aria-labelledby="pref-payment-label"
            aria-describedby="pref-payment-desc"
            value={defaultPayment}
            onChange={(e) => handleDefaultPaymentChange(e.target.value)}
            className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-semibold outline-none focus:border-foreground/30 transition-all cursor-pointer max-w-[130px]"
          >
            {PAYMENT_METHODS.map((pm) => (
              <option key={pm.id} value={pm.id}>
                {pm.name}
              </option>
            ))}
          </select>
        </div>

        {/* Email Digest */}
        <div className="w-full flex items-center justify-between p-4 rounded-2xl bg-secondary/50 border border-border/40">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-background flex items-center justify-center text-foreground shadow-sm">
              <Mail size={16} />
            </div>
            <div className="text-left">
              <p id="pref-digest-label" className="text-sm font-semibold">spending digest</p>
              <p id="pref-digest-desc" className="text-xs text-muted-foreground">email summary statements</p>
            </div>
          </div>
          <select
            aria-labelledby="pref-digest-label"
            aria-describedby="pref-digest-desc"
            value={emailDigest}
            onChange={(e) => handleEmailDigestChange(e.target.value)}
            className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-semibold outline-none focus:border-foreground/30 transition-all cursor-pointer max-w-[130px]"
          >
            <option value="none">Off</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
      </motion.div>

      {/* Actions */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.14 }}
        className="space-y-2"
      >
        <h2 className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider px-1">actions</h2>

        <Link href="/changelog" className="w-full flex items-center justify-between p-4 rounded-2xl bg-secondary/50 hover:bg-muted transition-all duration-200 border border-border/40 block">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-background flex items-center justify-center text-foreground shadow-sm">
              <GitBranch size={16} />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold">version & features</p>
              <p className="text-xs text-muted-foreground">app release history and roadmap</p>
            </div>
          </div>
          <ChevronRight size={16} className="text-muted-foreground" />
        </Link>

        <Link href="/recurring" className="w-full flex items-center justify-between p-4 rounded-2xl bg-violet-500/5 hover:bg-violet-500/10 transition-all duration-200 border border-violet-500/20 block">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-violet-500/10 flex items-center justify-center text-violet-500 shadow-sm">
              <Repeat size={16} />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-violet-600 dark:text-violet-400">recurring expenses</p>
              <p className="text-xs text-muted-foreground">manage auto-scheduled bills</p>
            </div>
          </div>
          <ChevronRight size={16} className="text-violet-400" />
        </Link>

        <Link href="/analytics" className="w-full flex items-center justify-between p-4 rounded-2xl bg-secondary/50 hover:bg-muted transition-all duration-200 border border-border/40 block">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-background flex items-center justify-center text-foreground shadow-sm">
              <BarChart3 size={16} />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold">analytics insights</p>
              <p className="text-xs text-muted-foreground">view spending summaries</p>
            </div>
          </div>
          <ChevronRight size={16} className="text-muted-foreground" />
        </Link>

        <button
          onClick={handleExportData}
          className="w-full flex items-center justify-between p-4 rounded-2xl bg-secondary/50 hover:bg-muted transition-all duration-200 border border-border/40 cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-background flex items-center justify-center text-foreground shadow-sm">
              <Download size={16} />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold">export CSV report</p>
              <p className="text-xs text-muted-foreground">download backup files</p>
            </div>
          </div>
          <ChevronRight size={16} className="text-muted-foreground" />
        </button>
      </motion.div>

      {/* Sign Out */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.16 }}
      >
        <button
          id="logout-btn"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2.5 p-4 h-13 rounded-2xl bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-950/20 dark:text-red-400 transition-all font-bold text-sm border border-red-100 dark:border-red-900/20 cursor-pointer"
        >
          <LogOut size={15} />
          sign out
        </button>
      </motion.div>

    </div>
  );
}
