'use client';

import { motion } from 'framer-motion';
import { GitBranch, ArrowLeft, Star, Settings2, Sparkles, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

export default function ChangelogPage() {
  const features = [
    {
      title: 'Group Balance Splits',
      desc: 'Create groups, propose members, and let the system compute optimal debt repayments automatically.',
      icon: Settings2,
      color: 'text-blue-500 bg-blue-500/10',
    },
    {
      title: 'Quick Expense Entry',
      desc: 'Quickly log personal or group expenses with title, amount, split method, and payment types.',
      icon: Sparkles,
      color: 'text-purple-500 bg-purple-500/10',
    },
    {
      title: 'Smart Analytics',
      desc: 'Gain insights into your spending behaviors through interactive charts and historical records.',
      icon: Star,
      color: 'text-amber-500 bg-amber-500/10',
    },
    {
      title: 'Recurring Automation',
      desc: 'Auto-schedule bills and income on daily, weekly, monthly, or yearly cycles. Managed via the Recurring page.',
      icon: CheckCircle2,
      color: 'text-violet-500 bg-violet-500/10',
    },
  ];

  const versionHistory = [
    {
      version: 'v2.0.0 (Latest)',
      date: 'July 12, 2026',
      changes: [
        'Recurring Expenses Automation: auto-creates due expenses daily via Vercel Cron (daily, weekly, monthly, yearly).',
        'Recurring Manager page at /recurring: view, pause/resume, edit, and delete recurring templates.',
        'Dashboard Upcoming Bills widget: horizontally scrollable cards showing bills due in the next 7 days, color-coded by urgency.',
        'Recurring income support: salary and freelance entries can now be set to auto-recur.',
        'New schema fields on Expense: nextDueDate (indexed), isPaused, recurringParentId.',
        'Cron API route at /api/cron/recurring protected by CRON_SECRET, with vercel.json schedule config.',
        'Recurring nav item added to sidebar and profile page quick-links.',
      ],
      type: 'major',
    },
    {
      version: 'v1.3.0',
      date: 'July 12, 2026',
      changes: [
        'Redesigned the login landing page with 9 unique, highly creative sections, each featuring its own background, copy, and inline hand-drawn sketchpen SVGs.',
        'Added a sticky navigation header to the login page for improved layout and accessibility.',
        'Implemented a spending density heatmap on the dashboard calendar, dynamically coloring cells based on daily spending ratio against the peak monthly spending day.',
      ],
      type: 'minor',
    },
    {
      version: 'v1.2.0',
      date: 'July 12, 2026',
      changes: [
        'Added majority voting logic (maximum/2) for member removal proposals, excluding the member being removed.',
        'Added self-voting protection to prevent members from voting on their own removal.',
        'Added proposal cancellation to allow proposal creators to cancel/close their pending proposals.',
        'Added admin contact notices for non-admin users attempting to close or re-open groups.',
        'Fixed rendering crash and server component exception when rejecting edit expense proposals.',
      ],
      type: 'minor',
    },
    {
      version: 'v1.1.0',
      date: 'June 2026',
      changes: [
        'Added email summary statement configurations and digests.',
        'Implemented custom base currencies (USD, INR, EUR, GBP).',
        'Optimized database indexing for faster group balances retrieval.',
      ],
      type: 'minor',
    },
    {
      version: 'v1.0.0',
      date: 'May 2026',
      changes: [
        'Initial launch of Mibu budget tracker.',
        'Core features: Numpad entry, group ledger, and peer settlement flow.',
      ],
      type: 'minor',
    },
  ];


  return (
    <div className="page-content pb-16 max-w-xl space-y-8">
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
          <h1 className="text-2xl font-bold">App Version & Features</h1>
          <p className="text-xs text-muted-foreground mt-0.5">release details and active features ledger</p>
        </div>
      </motion.div>

      {/* App Version Card */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.05 }}
        className="relative overflow-hidden p-6 rounded-3xl bg-foreground text-background shadow-xl"
      >
        <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-background/5 blur-2xl pointer-events-none" />
        <div className="flex items-center justify-between relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-background text-foreground flex items-center justify-center text-lg font-black shadow-sm shrink-0">
              <GitBranch size={20} />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight">Version 2.0.0</p>
              <p className="text-xs opacity-60 mt-0.5">Production Build (Stable)</p>
            </div>
          </div>
          <span className="text-[10px] bg-green-500/20 text-green-300 border border-green-500/30 px-2.5 py-1 rounded-full font-semibold uppercase tracking-wider">
            Up to date
          </span>
        </div>
      </motion.div>

      {/* Active Features Section */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="space-y-3"
      >
        <h2 className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider px-1">active core features</h2>
        <div className="space-y-2">
          {features.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="p-4 rounded-2xl bg-secondary/50 border border-border/40 flex items-start gap-4">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${feat.color}`}>
                  <Icon size={16} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold">{feat.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{feat.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </motion.div>

      {/* Release Notes Timeline */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.12 }}
        className="space-y-4"
      >
        <h2 className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider px-1">release changelog</h2>
        <div className="space-y-4 relative pl-4 border-l border-border/60">
          {versionHistory.map((hist, idx) => (
            <div key={hist.version} className="relative space-y-2">
              {/* Timeline dot */}
              <div className={`absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-background ${
                idx === 0 ? 'bg-green-500 ring-4 ring-green-500/10' : 'bg-muted-foreground/40'
              }`} />
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">{hist.version}</h3>
                <span className="text-[10px] text-muted-foreground">{hist.date}</span>
              </div>
              <ul className="space-y-1.5 pl-4 list-disc text-xs text-muted-foreground leading-relaxed">
                {hist.changes.map((change, cIdx) => (
                  <li key={cIdx}>{change}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
