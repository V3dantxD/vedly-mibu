import 'server-only';

import connectDB from '@/lib/mongodb';
import Expense from '@/models/Expense';
import { round2 } from '@/lib/money';

/**
 * Recurring-transaction engine.
 *
 * Single source of truth, imported by the cron route. It previously existed as
 * two divergent copies — one in the route, one exposed as a browser-callable
 * Server Action that took the cron secret as an argument.
 */

export type RecurringFrequency = 'daily' | 'weekly' | 'monthly' | 'yearly';

/**
 * Advances a date by one billing cycle.
 *
 * Month and year steps clamp to the end of the target month, so a bill due on
 * the 31st becomes the 28th/30th rather than silently rolling into the next
 * month — `new Date(2026, 0, 31).setMonth(1)` yields March 3rd.
 */
export function computeNextDueDate(baseDate: Date, frequency: RecurringFrequency): Date {
  const next = new Date(baseDate);

  switch (frequency) {
    case 'daily':
      next.setDate(next.getDate() + 1);
      break;
    case 'weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'monthly':
      addMonthsClamped(next, 1);
      break;
    case 'yearly':
      addMonthsClamped(next, 12);
      break;
  }

  return next;
}

function addMonthsClamped(date: Date, months: number): void {
  const targetDay = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);

  const lastDayOfTargetMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(targetDay, lastDayOfTargetMonth));
}

/** Never generate more than this many entries for one template in a single run. */
const MAX_CATCHUP_CYCLES = 60;

/** Templates loaded per batch, to bound memory on a serverless invocation. */
const BATCH_SIZE = 200;

export interface RecurringRunResult {
  processed: number;
  templatesScanned: number;
  errors: string[];
}

/**
 * Materialises every recurring template that has come due.
 *
 * Idempotent: `nextDueDate` is advanced past today before the run ends, so a
 * retried invocation on the same day is a no-op. If the cron was down for a
 * week, each daily template catches up all seven missed entries rather than
 * generating one and silently dropping the rest.
 */
export async function processDueRecurringExpenses(
  now: Date = new Date(),
  { userId }: { userId?: string } = {}
): Promise<RecurringRunResult> {
  await connectDB();

  const endOfToday = new Date(now);
  endOfToday.setHours(23, 59, 59, 999);

  let processed = 0;
  let templatesScanned = 0;
  const errors: string[] = [];

  // Paginate by _id so a growing template set cannot exhaust memory.
  let lastId: unknown = null;

  for (;;) {
    const filter: Record<string, unknown> = {
      isRecurring: true,
      isPaused: false,
      recurringParentId: null,
    };
    // Scoped runs let a signed-in user catch up their own bills without being
    // able to touch anyone else's.
    if (userId) filter.userId = userId;
    if (lastId) filter._id = { $gt: lastId };

    const templates = await Expense.find(filter).sort({ _id: 1 }).limit(BATCH_SIZE);
    if (templates.length === 0) break;

    lastId = templates[templates.length - 1]._id;
    templatesScanned += templates.length;

    for (const template of templates) {
      try {
        processed += await materialiseTemplate(template, endOfToday);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        errors.push(`template ${template._id}: ${message}`);
      }
    }

    if (templates.length < BATCH_SIZE) break;
  }

  return { processed, templatesScanned, errors };
}

async function materialiseTemplate(
  template: {
    _id: unknown;
    userId: unknown;
    amount: number;
    title: string;
    category: string;
    paidTo?: string;
    reason?: string;
    merchant?: string;
    paymentMethod: string;
    card?: string;
    notes?: string;
    date?: Date;
    createdAt?: Date;
    nextDueDate?: Date | null;
    recurringFrequency?: RecurringFrequency | null;
    save(): Promise<unknown>;
  },
  endOfToday: Date
): Promise<number> {
  const frequency: RecurringFrequency = template.recurringFrequency ?? 'monthly';

  // Legacy templates predate nextDueDate; derive it from the original date.
  let dueDate = template.nextDueDate
    ? new Date(template.nextDueDate)
    : computeNextDueDate(new Date(template.date ?? template.createdAt ?? new Date()), frequency);

  let created = 0;

  while (dueDate <= endOfToday && created < MAX_CATCHUP_CYCLES) {
    await Expense.create({
      userId: template.userId,
      amount: round2(template.amount),
      title: template.title,
      category: template.category,
      paidTo: template.paidTo || '',
      reason: template.reason || '',
      merchant: template.merchant || '',
      paymentMethod: template.paymentMethod,
      card: template.card || '',
      notes: template.notes || '',
      date: dueDate,
      // The generated entry is an ordinary transaction, not another template.
      isRecurring: false,
      recurringParentId: template._id,
    });

    created++;
    dueDate = computeNextDueDate(dueDate, frequency);

    // Persist after each cycle so an invocation that times out mid-catch-up
    // resumes from where it stopped instead of re-creating what it already did.
    template.nextDueDate = dueDate;
    await template.save();
  }

  if (created === 0 && !template.nextDueDate) {
    template.nextDueDate = dueDate;
    await template.save();
  }

  return created;
}
