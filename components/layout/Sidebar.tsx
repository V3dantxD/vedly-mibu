'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOutAndClearCaches } from '@/lib/sign-out';
import { motion } from 'framer-motion';
import { LayoutDashboard, Users, Plus, CalendarDays, Settings, LogOut, TrendingUp, GitBranch, Repeat } from 'lucide-react';

import Image from 'next/image';

const navItems = [
  { href: '/', icon: LayoutDashboard, label: 'Home' },
  { href: '/groups', icon: Users, label: 'Groups' },
  { href: '/add', icon: Plus, label: 'Add Expense' },
  { href: '/history', icon: CalendarDays, label: 'History' },
  { href: '/recurring', icon: Repeat, label: 'Recurring' },
  { href: '/analytics', icon: TrendingUp, label: 'Analytics' },
  { href: '/changelog', icon: GitBranch, label: 'Version & Info' },
  { href: '/profile', icon: Settings, label: 'Profile' },
];

export default function Sidebar({ className = '' }: { className?: string }) {
  const pathname = usePathname();

  return (
    <aside
      className={`fixed top-0 left-0 h-screen w-[240px] flex flex-col z-30 overflow-hidden bg-background/90 backdrop-blur-md border-r border-border/40 shadow-sm ${className}`}
    >
      {/* Brand */}
      <div className="px-6 pt-8 pb-5 flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl overflow-hidden bg-foreground text-background flex items-center justify-center select-none shadow-md transition-transform duration-300 hover:scale-105 relative">
          <Image src="/logo.jpg" alt="mibu logo" fill sizes="36px" className="object-cover" priority />
        </div>
        <div>
          <span className="font-black text-[18px] tracking-tight leading-none text-foreground">mibu</span>
          <p className="text-[9px] text-muted-foreground mt-0.5 font-bold tracking-widest uppercase">budget</p>
        </div>
      </div>

      {/* Divider */}
      <div className="mx-6 h-[1px] bg-border/40 mb-5" />

      {/* Nav Items */}
      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto no-scrollbar">
        {navItems.map((item) => {
          const isActive = item.href === '/'
            ? pathname === '/'
            : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group ${isActive
                ? 'text-foreground bg-sidebar-accent font-semibold'
                : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent/60'
                }`}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active"
                  className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-5 rounded-r-full bg-foreground"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-150 ${isActive ? 'bg-foreground text-background' : 'bg-transparent group-hover:bg-border/50'
                }`}>
                <Icon size={15} strokeWidth={isActive ? 2.5 : 2} />
              </div>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="p-3 border-t border-sidebar-border">
        <button
          onClick={() => signOutAndClearCaches()}
          className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-sm font-medium text-red-500/80 hover:text-red-600 hover:bg-red-50/70 dark:hover:bg-red-950/20 transition-all duration-150 cursor-pointer"
        >
          <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-red-50 dark:bg-red-950/30">
            <LogOut size={14} />
          </div>
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
