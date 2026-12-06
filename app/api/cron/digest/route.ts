import { NextRequest, NextResponse } from 'next/server';

import { authorizeCronRequest } from '@/lib/cron-auth';
import { sendDueDigests } from '@/lib/digest';

/** Never cached — a cron run must actually run. */
export const dynamic = 'force-dynamic';

/** Sending a batch of emails is slower than the default budget allows. */
export const maxDuration = 60;

/**
 * Daily sweep for spending digests.
 *
 * Runs every day and mails only the users whose weekly/monthly period has
 * elapsed — see `lib/digest.ts`. Scheduling it daily rather than weekly means a
 * user who switches cadence starts receiving mail at the right interval without
 * waiting for a fixed send day.
 */
export async function GET(request: NextRequest) {
  const auth = authorizeCronRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const result = await sendDueDigests();

    console.log(
      `[cron/digest] sent=${result.sent} skipped=${result.skipped} errors=${result.errors.length}`
    );

    return NextResponse.json({
      ok: true,
      sent: result.sent,
      skipped: result.skipped,
      errors: result.errors,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[cron/digest] fatal error:', error);
    return NextResponse.json({ error: 'Cron job failed' }, { status: 500 });
  }
}
