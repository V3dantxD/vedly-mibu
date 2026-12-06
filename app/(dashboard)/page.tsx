import { getDashboardData, getUpcomingBills, getUserPreferences } from '@/actions/expense';
import { unwrapOr } from '@/lib/action-result';
import DashboardClient from '@/components/dashboard/DashboardClient';
import type { DashboardData, ITransaction } from '@/types';

/**
 * RSC entry point for the dashboard.
 *
 * Fetches the initial 'this month' snapshot in parallel on the server so the
 * client island hydrates with real data rather than an empty skeleton. When the
 * user picks a different period, DashboardClient re-fetches client-side.
 *
 * Auth is guaranteed by proxy.ts at the edge — no session check needed here.
 */
export default async function HomePage() {
  const [dashboardResult, prefsResult, billsResult] = await Promise.all([
    getDashboardData('this month'),
    getUserPreferences(),
    getUpcomingBills(7),
  ]);

  const initialData = unwrapOr(dashboardResult, null) as DashboardData | null;
  const initialUpcomingBills = unwrapOr(billsResult, []) as unknown as ITransaction[];
  const preferences = unwrapOr(prefsResult, null) as { monthlyBudget?: number } | null;
  const initialMonthlyBudget = preferences?.monthlyBudget ?? 0;

  return (
    <DashboardClient
      initialData={initialData}
      initialUpcomingBills={initialUpcomingBills}
      initialMonthlyBudget={initialMonthlyBudget}
    />
  );
}
