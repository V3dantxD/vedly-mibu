import 'server-only';

import { timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';

import { getEnv } from '@/lib/env';

/**
 * Shared authentication for the scheduled routes.
 *
 * Vercel Cron sends `Authorization: Bearer $CRON_SECRET` automatically once the
 * variable is set in the project, so the header is the only accepted channel.
 * The previous implementation also honoured `?secret=`, which writes the secret
 * into access logs, browser history, and any outbound Referer.
 */

/**
 * Constant-time comparison. A plain `!==` leaks the length of the matching
 * prefix through response timing, which is enough to recover a secret given
 * enough requests.
 */
function secretMatches(provided: string | null, expected: string): boolean {
  if (!provided) return false;

  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
}

export type CronAuthResult =
  | { ok: true }
  | { ok: false; status: 401 | 500; error: string };

export function authorizeCronRequest(request: NextRequest): CronAuthResult {
  let expected: string;
  try {
    expected = getEnv().CRON_SECRET;
  } catch (error) {
    console.error('[cron] env misconfigured:', error);
    return { ok: false, status: 500, error: 'Server misconfigured' };
  }

  const provided = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? null;

  if (!secretMatches(provided, expected)) {
    return { ok: false, status: 401, error: 'Unauthorized' };
  }

  return { ok: true };
}
