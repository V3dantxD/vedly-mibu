import 'server-only';

import mongoose from 'mongoose';

import connectDB from '@/lib/mongodb';
import { sendSpendingDigestEmail, type DigestSummary } from '@/lib/mail';
import { fromPaise, toPaise } from '@/lib/money';
import Expense from '@/models/Expense';
import SplitExpense from '@/models/SplitExpense';
import User from '@/models/User';
import UserPreferences from '@/models/UserPreferences';

/**
 * Spending digest engine.
 *
 * The `emailDigest` preference has been settable since the profile page shipped
 * but nothing ever read it, so users who chose "weekly" received nothing. This
 * is the missing half.
 *
 * Driven by `app/api/cron/digest/route.ts`, which runs daily; this module
 * decides who is actually due.
 */

export type DigestCadence = 'weekly' | 'monthly';

/** Preference rows loaded per batch, to bound memory on a serverless invocation. */
const BATCH_SIZE = 100;

/** Categories listed individually in the email before the rest are grouped. */
const TOP_CATEGORY_COUNT = 5;

export interface DigestRunResult {
  sent: number;
  skipped: number;
  errors: string[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * True when enough time has passed since the last send.
 *
 * Deliberately a duration rather than a calendar boundary: the cron can fire
 * late, be retried, or be scheduled twice, and this must never mail the same
 * person twice for one period. The one-day slack stops a run that starts a few
 * minutes early from skipping a whole cycle.
 */
function isDue(cadence: DigestCadence, lastSentAt: Date | null, now: Date): boolean {
  if (!lastSentAt) return true;

  const elapsed = now.getTime() - lastSentAt.getTime();
  const period = cadence === 'weekly' ? 7 * DAY_MS : 30 * DAY_MS;

  return elapsed >= period - DAY_MS;
}

/** Start of the window a digest covers. */
function periodStart(cadence: DigestCadence, now: Date): Date {
  const start = new Date(now);
  start.setDate(start.getDate() - (cadence === 'weekly' ? 7 : 30));
  start.setHours(0, 0, 0, 0);
  return start;
}

/**
 * Aggregates one user's activity for the window.
 *
 * Personal expenses and the user's own share of group expenses are counted
 * together — that is what the dashboard shows, so the digest must agree with it.
 * Sums run through paise so a month of transactions cannot drift.
 */
async function buildSummary(
  userId: mongoose.Types.ObjectId,
  from: Date,
  to: Date
): Promise<DigestSummary | null> {
  const [personal, splits] = await Promise.all([
    Expense.aggregate<{ category: string; total: number; count: number }>([
      { $match: { userId, date: { $gte: from, $lte: to } } },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      {
        $project: { _id: 0, category: '$_id', total: 1, count: 1 },
      },
    ]),
    SplitExpense.aggregate<{ total: number; count: number }>([
      { $match: { date: { $gte: from, $lte: to }, 'participants.userId': userId } },
      { $unwind: '$participants' },
      { $match: { 'participants.userId': userId } },
      { $group: { _id: null, total: { $sum: '$participants.amount' }, count: { $sum: 1 } } },
    ]),
  ]);

  const rows = personal;

  let spentPaise = 0;
  let transactionCount = 0;
  const byCategory = new Map<string, number>();

  for (const row of rows) {
    transactionCount += row.count;
    spentPaise += toPaise(row.total);
    byCategory.set(row.category, (byCategory.get(row.category) ?? 0) + toPaise(row.total));
  }

  const splitTotal = splits[0]?.total ?? 0;
  const splitCount = splits[0]?.count ?? 0;
  if (splitCount > 0) {
    spentPaise += toPaise(splitTotal);
    transactionCount += splitCount;
    byCategory.set('Group expenses', (byCategory.get('Group expenses') ?? 0) + toPaise(splitTotal));
  }

  // Nothing happened in the window — say nothing rather than mail an empty report.
  if (transactionCount === 0) return null;

  const sorted = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const top = sorted.slice(0, TOP_CATEGORY_COUNT);
  const restPaise = sorted.slice(TOP_CATEGORY_COUNT).reduce((sum, [, paise]) => sum + paise, 0);

  const categories = top.map(([name, paise]) => ({ name, amount: fromPaise(paise) }));
  if (restPaise > 0) {
    categories.push({ name: 'Everything else', amount: fromPaise(restPaise) });
  }

  return {
    from,
    to,
    spent: fromPaise(spentPaise),
    transactionCount,
    categories,
  };
}

/**
 * Sends every digest that has come due.
 *
 * Failures are collected per user rather than thrown, so one bad address cannot
 * stop the rest of the run. `lastDigestSentAt` is only stamped after a
 * successful send.
 */
export async function sendDueDigests(now: Date = new Date()): Promise<DigestRunResult> {
  await connectDB();

  let sent = 0;
  let skipped = 0;
  const errors: string[] = [];

  let lastId: unknown = null;

  for (;;) {
    const filter: Record<string, unknown> = { emailDigest: { $in: ['weekly', 'monthly'] } };
    if (lastId) filter._id = { $gt: lastId };

    const batch = await UserPreferences.find(filter).sort({ _id: 1 }).limit(BATCH_SIZE);
    if (batch.length === 0) break;

    lastId = batch[batch.length - 1]._id;

    for (const prefs of batch) {
      try {
        const cadence = prefs.emailDigest as DigestCadence;

        if (!isDue(cadence, prefs.lastDigestSentAt ?? null, now)) {
          skipped++;
          continue;
        }

        const user = await User.findById(prefs.userId).select('name email').lean<{
          name?: string;
          email?: string;
        } | null>();

        if (!user?.email) {
          skipped++;
          continue;
        }

        const summary = await buildSummary(prefs.userId, periodStart(cadence, now), now);

        if (!summary) {
          // Quiet period. Stamp anyway so the next run doesn't re-check
          // the same empty window every day.
          prefs.lastDigestSentAt = now;
          await prefs.save();
          skipped++;
          continue;
        }

        await sendSpendingDigestEmail(user.email, user.name ?? 'there', cadence, summary);

        prefs.lastDigestSentAt = now;
        await prefs.save();
        sent++;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        errors.push(`prefs ${prefs._id}: ${message}`);
      }
    }

    if (batch.length < BATCH_SIZE) break;
  }

  return { sent, skipped, errors };
}
