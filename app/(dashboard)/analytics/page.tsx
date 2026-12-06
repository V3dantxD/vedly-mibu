import { getExpenses } from '@/actions/expense';
import { unwrapOr } from '@/lib/action-result';
import AnalyticsClient from '@/components/dashboard/AnalyticsClient';
import type { ITransaction } from '@/types';

/**
 * RSC entry point for the analytics page.
 *
 * Prefetches the full expense history server-side (up to 1000 records).
 * AnalyticsClient receives the raw list and does all filtering + charting
 * in-memory — no client-side data loading needed.
 *
 * Auth is guaranteed by proxy.ts at the edge.
 */
export default async function AnalyticsPage() {
  const result = await getExpenses({ limit: 1000 });
  const initialExpenses = unwrapOr(result, []) as unknown as ITransaction[];

  return <AnalyticsClient initialExpenses={initialExpenses} />;
}
