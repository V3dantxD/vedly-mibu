import Sidebar from '@/components/layout/Sidebar';
import BottomNav from '@/components/layout/BottomNav';

/**
 * Server Component shell.
 *
 * Auth is enforced at the edge by proxy.ts — every request that reaches this
 * layout already carries a valid JWT. The old `useSession` + `useEffect`
 * redirect was redundant AND forced the entire layout tree (including every
 * child page) to be a Client Component, preventing RSC rendering.
 *
 * The loading skeleton is now handled by app/(dashboard)/loading.tsx, which
 * Next.js streams automatically while server components resolve.
 */
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 overflow-hidden">
      {/* Lets keyboard users jump past the sidebar's eight nav links. */}
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Ambient background glows */}
      <div
        aria-hidden="true"
        className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] rounded-full bg-foreground/[0.02] dark:bg-foreground/[0.01] blur-[120px] pointer-events-none z-0"
      />
      <div
        aria-hidden="true"
        className="absolute bottom-[-10%] left-[10%] w-[600px] h-[600px] rounded-full bg-foreground/[0.015] dark:bg-foreground/[0.008] blur-[140px] pointer-events-none z-0"
      />

      {/* Sidebar navigation — desktop only */}
      <Sidebar className="hidden md:flex" />

      {/* Scrollable content area */}
      {/* `data-scroll-container` is what `useDialogBehaviour` locks while a
          dialog is open — this shell scrolls here, not on `body`. */}
      <div
        data-scroll-container
        className="absolute inset-0 md:left-[240px] overflow-y-auto overflow-x-hidden z-10 bg-background"
      >
        <main id="main-content" tabIndex={-1} className="min-h-full pb-24 md:pb-10 outline-none">
          {children}
        </main>
      </div>

      {/* Bottom navigation — mobile only, outside scroll container for reliable fixed positioning */}
      <BottomNav />
    </div>
  );
}
