import { NextRequest, NextResponse } from 'next/server';

import { authorizeCronRequest } from '@/lib/cron-auth';
import { processDueRecurringExpenses } from '@/lib/recurring';

/** Never cached — a cron run must actually run. */
export const dynamic = 'force-dynamic';

/** Catching up many templates can outlast the default budget. */
export const maxDuration = 60;

export async function GET(request: NextRequest) {
  const auth = authorizeCronRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const result = await processDueRecurringExpenses();

    console.log(
      `[cron/recurring] scanned=${result.templatesScanned} processed=${result.processed} errors=${result.errors.length}`
    );

    return NextResponse.json({
      ok: true,
      processed: result.processed,
      templatesScanned: result.templatesScanned,
      errors: result.errors,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    // The caller is authenticated, but the message can still carry connection
    // strings, so it is logged rather than returned.
    console.error('[cron/recurring] fatal error:', error);
    return NextResponse.json({ error: 'Cron job failed' }, { status: 500 });
  }
}
