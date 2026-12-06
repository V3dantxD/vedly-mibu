'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { LayoutDashboard, Users, Plus, CalendarDays, Menu, Settings, Repeat, TrendingUp, GitBranch, X } from 'lucide-react';
import Image from 'next/image';
import { useDialogBehaviour } from '@/components/ui/Modal';

const mainNavItems = [
  { href: '/', icon: LayoutDashboard, label: 'Home' },
  { href: '/groups', icon: Users, label: 'Groups' },
  { href: '/add', icon: Plus, label: 'Add', isCenter: true },
  { href: '/history', icon: CalendarDays, label: 'History' },
];

const secondaryNavItems = [
  { href: '/profile', icon: Settings, label: 'Profile Settings', desc: 'Account preferences & details' },
  { href: '/recurring', icon: Repeat, label: 'Recurring Automation', desc: 'Scheduled bills & salaries' },
  { href: '/analytics', icon: TrendingUp, label: 'Analytics Insights', desc: 'Spending trends & charts' },
  { href: '/changelog', icon: GitBranch, label: 'Version & Roadmap', desc: 'Update details & release notes' },
];

export default function BottomNav({ className = '' }: { className?: string }) {
  const pathname = usePathname();
  // The drawer is tied to the route it was opened on, so navigating anywhere
  // closes it automatically. Deriving it beats an effect that syncs on
  // `pathname`: no extra render pass, and it also covers back/forward, which a
  // per-link onClick would miss.
  const [openedOnPath, setOpenedOnPath] = useState<string | null>(null);
  const menuOpen = openedOnPath === pathname;
  const menuRef = useRef<HTMLDivElement>(null);
  const closeMenu = useCallback(() => setOpenedOnPath(null), []);

  // Click outside to close drawer
  useEffect(() => {
    if (!menuOpen) return;
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenedOnPath(null);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  // The drawer covers the page and takes the user's whole attention, so it is a
  // modal dialog and needs the same treatment: Escape dismisses, Tab stays
  // inside, and focus returns to the Menu button on close.
  useDialogBehaviour(menuOpen, closeMenu, menuRef);

  if (pathname === '/add') {
    return null;
  }

  const isSecondaryActive = secondaryNavItems.some(item => pathname.startsWith(item.href));

  return (
    <>
      <nav
        className={`fixed bottom-0 left-0 right-0 z-50 md:hidden ${className}`}
        role="navigation"
        aria-label="Main navigation"
      >
        {/* Glass background that extends to the true bottom of the viewport */}
        <div className="glass border-t border-border/30 shadow-[0_-4px_20px_rgba(0,0,0,0.04)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.2)]">
          <div className="flex items-center justify-around px-2 pt-2 pb-2" style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0.5rem))' }}>
            {mainNavItems.map((item) => {
              const isActive = item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);
              const Icon = item.icon;

              if (item.isCenter) {
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    id="nav-add"
                    aria-label="Add expense"
                    className="relative -mt-6 flex flex-col items-center"
                  >
                    <motion.div
                      whileTap={{ scale: 0.88 }}
                      whileHover={{ scale: 1.05 }}
                      className="w-14 h-14 rounded-2xl overflow-hidden bg-foreground text-background flex items-center justify-center shadow-xl shadow-foreground/20 relative"
                    >
                      <Image
                        src="/logo.jpg"
                        alt="mibu logo"
                        fill
                        sizes="56px"
                        className="object-cover"
                        priority
                      />
                    </motion.div>
                  </Link>
                );
              }

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  id={`nav-${item.label.toLowerCase()}`}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                  className="relative flex flex-col items-center gap-1 py-1 px-4 min-w-[52px]"
                >
                  <motion.div
                    whileTap={{ scale: 0.82 }}
                    className="relative flex flex-col items-center gap-1"
                  >
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 ${
                      isActive ? 'bg-foreground text-background' : 'text-muted-foreground'
                    }`}>
                      <Icon
                        size={18}
                        strokeWidth={isActive ? 2.5 : 1.75}
                      />
                    </div>
                    <span className={`text-[9px] font-semibold tracking-wide transition-colors duration-200 ${
                      isActive ? 'text-foreground' : 'text-muted-foreground'
                    }`}>
                      {item.label}
                    </span>
                  </motion.div>

                  {isActive && !menuOpen && (
                    <motion.div
                      layoutId="bottom-nav-indicator"
                      className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-foreground"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                </Link>
              );
            })}

            {/* Menu Drawer Toggle Tab */}
            <button
              onClick={() => setOpenedOnPath(menuOpen ? null : pathname)}
              aria-label="More navigation"
              aria-expanded={menuOpen}
              aria-haspopup="dialog"
              className="relative flex flex-col items-center gap-1 py-1 px-4 min-w-[52px] cursor-pointer"
            >
              <motion.div
                whileTap={{ scale: 0.82 }}
                className="relative flex flex-col items-center gap-1"
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 ${
                  menuOpen || isSecondaryActive ? 'bg-foreground text-background' : 'text-muted-foreground'
                }`}>
                  <Menu
                    size={18}
                    strokeWidth={menuOpen || isSecondaryActive ? 2.5 : 1.75}
                  />
                </div>
                <span className={`text-[9px] font-semibold tracking-wide transition-colors duration-200 ${
                  menuOpen || isSecondaryActive ? 'text-foreground' : 'text-muted-foreground'
                }`}>
                  Menu
                </span>
              </motion.div>

              {isSecondaryActive && !menuOpen && (
                <motion.div
                  layoutId="bottom-nav-indicator"
                  className="absolute -top-0.5 left-1/2 -translate-x-1/2 w-4 h-0.5 rounded-full bg-foreground"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Slide-Up Drawer Menu Sheet */}
      <AnimatePresence>
        {menuOpen && (
          <>
            {/* Backdrop Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              aria-hidden="true"
              className="fixed inset-0 bg-black z-40 md:hidden"
              onClick={() => setOpenedOnPath(null)}
            />

            {/* Bottom Sheet Panel */}
            <motion.div
              ref={menuRef}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 280 }}
              role="dialog"
              aria-modal="true"
              aria-labelledby="nav-drawer-title"
              tabIndex={-1}
              // `dvh`, not `vh`: on mobile Safari `vh` is the *expanded* viewport,
              // so the sheet's own close button sat under the address bar.
              className="fixed bottom-0 left-0 right-0 z-50 max-h-[85dvh] bg-background border-t border-border/60 rounded-t-[32px] px-6 pt-5 pb-8 shadow-2xl md:hidden flex flex-col overflow-hidden outline-none"
              style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
            >
              {/* Drag bar indicator */}
              <div aria-hidden="true" className="w-12 h-1.5 rounded-full bg-muted mx-auto mb-5" />

              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 id="nav-drawer-title" className="font-extrabold text-lg text-foreground">Navigation Menu</h2>
                  <p className="text-xs text-muted-foreground">access other app features & preferences</p>
                </div>
                <button
                  onClick={() => setOpenedOnPath(null)}
                  aria-label="Close navigation menu"
                  className="w-8 h-8 rounded-full bg-secondary hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>

              {/* Drawer Navigation List */}
              <nav aria-label="Secondary" className="space-y-2 overflow-y-auto max-h-[50dvh]">
                {secondaryNavItems.map((item) => {
                  const isActive = pathname.startsWith(item.href);
                  const Icon = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      className={`flex items-center gap-4 p-4 rounded-2xl border transition-all ${
                        isActive
                          ? 'bg-foreground text-background border-foreground shadow-md'
                          : 'bg-secondary/40 hover:bg-secondary/80 border-border/30 text-foreground'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                        isActive ? 'bg-background text-foreground' : 'bg-background border border-border/40 text-muted-foreground'
                      }`}>
                        <Icon size={18} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate leading-tight">{item.label}</p>
                        <p className={`text-[10px] truncate mt-0.5 ${isActive ? 'opacity-85' : 'text-muted-foreground'}`}>
                          {item.desc}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </nav>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
