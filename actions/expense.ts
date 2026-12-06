'use server';

import mongoose from 'mongoose';
import { revalidatePath } from 'next/cache';
import type { z } from 'zod';

import connectDB from '@/lib/mongodb';
import Expense from '@/models/Expense';
import UserPreferences from '@/models/UserPreferences';
import SplitExpense from '@/models/SplitExpense';
import { requireUserId, toFailure, ValidationError } from '@/lib/dal';
import { ok, type ActionResult } from '@/lib/action-result';
import { escapeRegex, escapeCsvField } from '@/lib/sanitize';
import { round2 } from '@/lib/money';
import { computeNextDueDate, processDueRecurringExpenses, type RecurringFrequency } from '@/lib/recurring';
import {
  parseInput,
  createExpenseSchema,
  updateExpenseSchema,
  expenseFiltersSchema,
  dashboardPeriodSchema,
  calendarSchema,
  suggestionFieldSchema,
  userPreferencesSchema,
  recurringActionSchema,
  objectId,
} from '@/lib/validation';

/**
 * Every action here:
 *   1. establishes the caller with `requireUserId()`,
 *   2. parses its input with a Zod schema (Server Actions are public endpoints —
 *      the TypeScript parameter types are erased at runtime),
 *   3. writes only explicitly named fields, never a spread of client input,
 *   4. returns an `ActionResult` so validation messages survive the generic
 *      error masking Next.js applies to thrown errors in production.
 */

const MAX_PAGE_SIZE = 1000;
const DEFAULT_PAGE_SIZE = 50;
/** Cap on transactions embedded in the dashboard payload. */
const DASHBOARD_TRANSACTION_LIMIT = 100;

type Serializable = Record<string, unknown>;

/** Mongoose documents carry ObjectIds and Dates that cannot cross the RSC boundary. */
function serialize<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Parses input or throws a `ValidationError` whose message reaches the user. */
function parseOrThrow<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = parseInput(schema, input);
  if (!result.ok) throw new ValidationError(result.error);
  return result.data;
}

// ─── Create / update ─────────────────────────────────────────────────────────

export async function createExpense(input: unknown): Promise<ActionResult<Serializable>> {
  try {
    const userId = await requireUserId();
    const data = parseOrThrow(createExpenseSchema, input);

    await connectDB();

    const expenseDate = data.date ? new Date(data.date) : new Date();

    const nextDueDate =
      data.isRecurring && data.recurringFrequency
        ? computeNextDueDate(expenseDate, data.recurringFrequency as RecurringFrequency)
        : null;

    // Fields are assigned individually and `userId` comes from the session.
    // Spreading validated input would still be safe now that the schema is
    // strict, but naming them keeps the write surface explicit and auditable.
    const expense = await Expense.create({
      userId,
      amount: round2(data.amount),
      title: data.title,
      category: data.category,
      paidTo: data.paidTo ?? '',
      reason: data.reason ?? '',
      merchant: data.merchant ?? '',
      paymentMethod: data.paymentMethod,
      card: data.card ?? '',
      date: expenseDate,
      notes: data.notes ?? '',
      isRecurring: data.isRecurring ?? false,
      recurringFrequency: data.recurringFrequency ?? null,
      nextDueDate,
      groupId: null,
      recurringParentId: null,
    });

    await rememberSuggestions(userId, data);

    revalidatePath('/');
    revalidatePath('/history');
    revalidatePath('/recurring');

    return ok(serialize(expense.toObject()));
  } catch (error) {
    return toFailure(error, 'Could not save this transaction');
  }
}

/** Feeds the auto-complete lists on the add screen. */
async function rememberSuggestions(
  userId: string,
  data: { paidTo?: string; merchant?: string; reason?: string }
): Promise<void> {
  const addToSet: Record<string, string> = {};
  if (data.paidTo) addToSet.frequentPeople = data.paidTo;
  if (data.merchant) addToSet.frequentMerchants = data.merchant;
  if (data.reason) addToSet.frequentReasons = data.reason;

  if (Object.keys(addToSet).length === 0) return;

  await UserPreferences.findOneAndUpdate({ userId }, { $addToSet: addToSet }, { upsert: true });
}

export async function updateExpense(
  expenseIdInput: unknown,
  input: unknown
): Promise<ActionResult<Serializable>> {
  try {
    const userId = await requireUserId();
    const expenseId = parseOrThrow(objectId, expenseIdInput);
    const data = parseOrThrow(updateExpenseSchema, input);

    await connectDB();

    // Scoping the query by userId is the ownership check: another user's id
    // simply does not match, so there is no document to update.
    const expense = await Expense.findOne({ _id: expenseId, userId });
    if (!expense) throw new ValidationError('Transaction not found');

    if (data.amount !== undefined) expense.amount = round2(data.amount);
    if (data.title !== undefined) expense.title = data.title;
    if (data.category !== undefined) expense.category = data.category;
    if (data.paidTo !== undefined) expense.paidTo = data.paidTo;
    if (data.reason !== undefined) expense.reason = data.reason;
    if (data.merchant !== undefined) expense.merchant = data.merchant;
    if (data.paymentMethod !== undefined) expense.paymentMethod = data.paymentMethod;
    if (data.card !== undefined) expense.card = data.card;
    if (data.date !== undefined) expense.date = new Date(data.date);
    if (data.notes !== undefined) expense.notes = data.notes;
    if (data.isRecurring !== undefined) expense.isRecurring = data.isRecurring;
    if (data.recurringFrequency !== undefined) expense.recurringFrequency = data.recurringFrequency;

    // Changing the schedule (or the date it anchors to) invalidates the stored
    // due date; without this a template edited from monthly to daily keeps
    // firing on the old monthly cadence.
    const scheduleChanged =
      data.recurringFrequency !== undefined ||
      data.date !== undefined ||
      data.isRecurring !== undefined;

    if (scheduleChanged) {
      expense.nextDueDate =
        expense.isRecurring && expense.recurringFrequency
          ? computeNextDueDate(new Date(expense.date), expense.recurringFrequency as RecurringFrequency)
          : null;
    }

    await expense.save();

    revalidatePath('/');
    revalidatePath('/history');
    revalidatePath('/recurring');

    return ok(serialize(expense.toObject()));
  } catch (error) {
    return toFailure(error, 'Could not update this transaction');
  }
}

export async function deleteExpense(expenseIdInput: unknown): Promise<ActionResult<null>> {
  try {
    const userId = await requireUserId();
    const expenseId = parseOrThrow(objectId, expenseIdInput);

    await connectDB();

    const expense = await Expense.findOneAndDelete({ _id: expenseId, userId });
    if (!expense) throw new ValidationError('Transaction not found');

    revalidatePath('/');
    revalidatePath('/history');
    revalidatePath('/recurring');

    return ok(null);
  } catch (error) {
    return toFailure(error, 'Could not delete this transaction');
  }
}

export async function getExpenseById(expenseIdInput: unknown): Promise<ActionResult<Serializable>> {
  try {
    const userId = await requireUserId();
    const expenseId = parseOrThrow(objectId, expenseIdInput);

    await connectDB();

    const expense = await Expense.findOne({ _id: expenseId, userId }).lean();
    if (!expense) throw new ValidationError('Transaction not found');

    return ok(serialize(expense) as Serializable);
  } catch (error) {
    return toFailure(error, 'Could not load this transaction');
  }
}

// ─── Reading the merged feed ─────────────────────────────────────────────────

type Filters = {
  dateFrom?: string;
  dateTo?: string;
  category?: string;
  paymentMethod?: string;
  person?: string;
  search?: string;
  onlyRecurring?: boolean;
  limit?: number;
  skip?: number;
};

function buildDateRange(from?: string, to?: string): Record<string, Date> | null {
  const range: Record<string, Date> = {};
  if (from) range.$gte = new Date(from);
  if (to) range.$lte = new Date(to);
  return Object.keys(range).length > 0 ? range : null;
}

/**
 * Group splits are surfaced in the personal feed as synthetic expenses. They
 * are excluded whenever a filter could not possibly match one.
 */
function shouldIncludeSplits(filters: Filters): boolean {
  if (filters.onlyRecurring) return false;
  if (filters.category && filters.category !== 'other') return false;
  if (filters.paymentMethod && filters.paymentMethod !== 'split') return false;
  return true;
}

function personalExpenseQuery(userId: string, filters: Filters): Record<string, unknown> {
  const query: Record<string, unknown> = { userId: new mongoose.Types.ObjectId(userId), groupId: null };

  if (filters.onlyRecurring) query.recurringParentId = { $ne: null };

  const dateRange = buildDateRange(filters.dateFrom, filters.dateTo);
  if (dateRange) query.date = dateRange;

  if (filters.category) query.category = filters.category;
  if (filters.paymentMethod && filters.paymentMethod !== 'split') query.paymentMethod = filters.paymentMethod;
  if (filters.person) query.paidTo = filters.person;

  if (filters.search) {
    // Escaped so a pattern like `(a+)+$` is matched literally instead of
    // compiling into a catastrophically backtracking regex.
    const pattern = { $regex: escapeRegex(filters.search), $options: 'i' };
    query.$or = [
      { title: pattern },
      { merchant: pattern },
      { paidTo: pattern },
      { notes: pattern },
      { card: pattern },
    ];
  }

  return query;
}

function splitExpenseMatch(userId: string, filters: Filters): Record<string, unknown> {
  const match: Record<string, unknown> = {
    'participants.userId': new mongoose.Types.ObjectId(userId),
  };

  const dateRange = buildDateRange(filters.dateFrom, filters.dateTo);
  if (dateRange) match.date = dateRange;

  if (filters.search) {
    const pattern = { $regex: escapeRegex(filters.search), $options: 'i' };
    match.$or = [{ title: pattern }, { paidByName: pattern }];
  }

  return match;
}

/**
 * Returns one page of the merged personal + group-split feed.
 *
 * Sorting, skipping and limiting all happen inside MongoDB via `$unionWith`.
 * The previous implementation loaded every matching document from both
 * collections into the Node process and sliced the array, so each page of the
 * infinite scroll re-read the user's entire history.
 */
export async function getExpenses(input?: unknown): Promise<ActionResult<Serializable[]>> {
  try {
    const userId = await requireUserId();
    const filters = parseOrThrow(expenseFiltersSchema, input ?? {}) as Filters;

    await connectDB();

    const limit = Math.min(filters.limit ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE);
    const skip = filters.skip ?? 0;

    const pipeline: mongoose.PipelineStage[] = [
      { $match: personalExpenseQuery(userId, filters) },
      {
        $project: {
          userId: 1, groupId: 1, amount: 1, title: 1, category: 1,
          paidTo: 1, reason: 1, merchant: 1, paymentMethod: 1, card: 1,
          date: 1, notes: 1, isRecurring: 1, recurringFrequency: 1,
          recurringParentId: 1, createdAt: 1, updatedAt: 1,
        },
      },
    ];

    if (shouldIncludeSplits(filters)) {
      pipeline.push({
        $unionWith: {
          coll: SplitExpense.collection.name,
          pipeline: [
            { $match: splitExpenseMatch(userId, filters) },
            { $unwind: '$participants' },
            {
              $match: {
                'participants.userId': new mongoose.Types.ObjectId(userId),
                'participants.amount': { $gt: 0 },
              },
            },
            {
              $lookup: {
                from: 'groups',
                localField: 'groupId',
                foreignField: '_id',
                as: 'group',
                pipeline: [{ $project: { name: 1 } }],
              },
            },
            {
              $project: {
                userId: new mongoose.Types.ObjectId(userId),
                groupId: 1,
                groupName: { $ifNull: [{ $first: '$group.name' }, 'Group'] },
                amount: '$participants.amount',
                title: 1,
                category: 'other',
                paidTo: '$paidByName',
                paymentMethod: 'split',
                date: 1,
                totalAmount: '$amount',
                createdAt: 1,
                updatedAt: 1,
              },
            },
          ],
        },
      });
    }

    pipeline.push(
      { $sort: { date: -1, _id: -1 } },
      { $skip: skip },
      { $limit: limit }
    );

    const rows = await Expense.aggregate(pipeline);

    // The note is composed here rather than in the pipeline so currency and
    // wording stay in one place.
    const results = rows.map((row) =>
      row.paymentMethod === 'split'
        ? {
            ...row,
            notes: `Group split from "${row.groupName}". Total expense: ${row.totalAmount} paid by ${row.paidTo}.`,
          }
        : row
    );

    return ok(serialize(results) as Serializable[]);
  } catch (error) {
    return toFailure(error, 'Could not load transactions');
  }
}

// ─── Dashboard ───────────────────────────────────────────────────────────────

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

function resolvePeriod(period: string, now: Date): { startDate: Date; endDate: Date | null } {
  const monthIndex = MONTHS.indexOf(period.toLowerCase());

  if (period === 'today') {
    return { startDate: startOfDay(new Date(now)), endDate: null };
  }
  if (period === 'this week') {
    const day = now.getDay();
    // Weeks start Monday; Sunday (0) belongs to the week that began six days ago.
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day + (day === 0 ? -6 : 1));
    return { startDate: startOfDay(monday), endDate: null };
  }
  if (period === 'this year') {
    return { startDate: startOfDay(new Date(now.getFullYear(), 0, 1)), endDate: null };
  }
  if (monthIndex !== -1) {
    return {
      startDate: startOfDay(new Date(now.getFullYear(), monthIndex, 1)),
      endDate: endOfDay(new Date(now.getFullYear(), monthIndex + 1, 0)),
    };
  }
  return { startDate: startOfDay(new Date(now.getFullYear(), now.getMonth(), 1)), endDate: null };
}

function startOfDay(date: Date): Date {
  date.setHours(0, 0, 0, 0);
  return date;
}

function endOfDay(date: Date): Date {
  date.setHours(23, 59, 59, 999);
  return date;
}

export async function getDashboardData(periodInput?: unknown): Promise<ActionResult<{
  totalSpentAllTime: number;
  totalExpenses: number;
  monthlyData: Array<{ month: string; expense: number; amount: number }>;
  recentTransactions: Serializable[];
}>> {
  try {
    const userId = await requireUserId();
    const period = parseOrThrow(dashboardPeriodSchema, periodInput ?? 'this month') as string;

    await connectDB();

    const uid = new mongoose.Types.ObjectId(userId);
    const now = new Date();
    const { startDate, endDate } = resolvePeriod(period, now);

    const periodRange = endDate ? { $gte: startDate, $lte: endDate } : { $gte: startDate };
    const isAllTime = period === 'all time';

    const expenseQuery: Record<string, unknown> = { userId: uid, groupId: null };
    const splitQuery: Record<string, unknown> = { 'participants.userId': uid };
    if (!isAllTime) {
      expenseQuery.date = periodRange;
      splitQuery.date = periodRange;
    }

    const chartStart = startOfDay(new Date(now.getFullYear(), now.getMonth() - 5, 1));

    const [
      periodTransactions,
      periodExpenseTotals,
      chartExpenses,
      chartSplits,
      allTimeTotals,
      allTimeSplitTotal,
    ] = await Promise.all([
      // The visible feed is capped; the totals below come from aggregations
      // rather than from summing this list.
      Expense.find(expenseQuery).sort({ date: -1 }).limit(DASHBOARD_TRANSACTION_LIMIT).lean(),
      Expense.aggregate([
        { $match: expenseQuery },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      Expense.aggregate([
        { $match: { userId: uid, groupId: null, date: { $gte: chartStart } } },
        {
          $group: {
            _id: { year: { $year: '$date' }, month: { $month: '$date' } },
            total: { $sum: '$amount' },
          },
        },
      ]),
      SplitExpense.aggregate([
        { $match: { 'participants.userId': uid, date: { $gte: chartStart } } },
        { $unwind: '$participants' },
        { $match: { 'participants.userId': uid } },
        {
          $group: {
            _id: { year: { $year: '$date' }, month: { $month: '$date' } },
            total: { $sum: '$participants.amount' },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { userId: uid, groupId: null } },
        { $group: { _id: null, total: { $sum: '$amount' } } },
      ]),
      SplitExpense.aggregate([
        { $match: { 'participants.userId': uid } },
        { $unwind: '$participants' },
        { $match: { 'participants.userId': uid } },
        { $group: { _id: null, total: { $sum: '$participants.amount' } } },
      ]),
    ]);

    const periodSplits = await SplitExpense.aggregate([
      { $match: splitQuery },
      { $unwind: '$participants' },
      { $match: { 'participants.userId': uid, 'participants.amount': { $gt: 0 } } },
      { $group: { _id: null, total: { $sum: '$participants.amount' } } },
    ]);

    const periodSplitTotal = round2(periodSplits[0]?.total ?? 0);
    const totalExpenses = round2(round2(periodExpenseTotals[0]?.total ?? 0) + periodSplitTotal);

    const allTimeExpense = round2(allTimeTotals[0]?.total ?? 0);
    const allTimeSplit = round2(allTimeSplitTotal[0]?.total ?? 0);

    // Six-month chart, assembled from grouped aggregates rather than by
    // re-filtering every document in the range.
    const monthlyData = [];
    for (let offset = 5; offset >= 0; offset--) {
      const cursor = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const year = cursor.getFullYear();
      const month = cursor.getMonth() + 1; // $month is 1-indexed

      const inMonth = (r: { _id: { year: number; month: number } }) =>
        r._id.year === year && r._id.month === month;

      const personalTotal = chartExpenses.find(inMonth)?.total ?? 0;
      const splitTotal = chartSplits.find(inMonth)?.total ?? 0;

      const expense = round2(personalTotal + splitTotal);

      monthlyData.push({ month: MONTHS[cursor.getMonth()], expense, amount: expense });
    }

    const recentTransactions = await attachSplitsToFeed(userId, periodTransactions, splitQuery);

    return ok({
      totalSpentAllTime: round2(allTimeExpense + allTimeSplit),
      totalExpenses,
      monthlyData,
      recentTransactions: serialize(recentTransactions) as Serializable[],
    });
  } catch (error) {
    return toFailure(error, 'Could not load your dashboard');
  }
}

/** Merges the user's share of group splits into a personal transaction list. */
async function attachSplitsToFeed(
  userId: string,
  personal: unknown[],
  splitQuery: Record<string, unknown>
): Promise<unknown[]> {
  const uid = new mongoose.Types.ObjectId(userId);

  const splits = await SplitExpense.aggregate([
    { $match: splitQuery },
    { $unwind: '$participants' },
    { $match: { 'participants.userId': uid, 'participants.amount': { $gt: 0 } } },
    {
      $lookup: {
        from: 'groups',
        localField: 'groupId',
        foreignField: '_id',
        as: 'group',
        pipeline: [{ $project: { name: 1 } }],
      },
    },
    { $sort: { date: -1 } },
    { $limit: DASHBOARD_TRANSACTION_LIMIT },
  ]);

  const formatted = splits.map((split) => {
    const groupName = split.group?.[0]?.name ?? 'Group';
    return {
      _id: split._id,
      userId,
      groupId: split.groupId,
      groupName,
      amount: round2(split.participants.amount),
      title: split.title,
      category: 'other',
      paidTo: split.paidByName,
      paymentMethod: 'split',
      date: split.date,
      notes: `Group split from "${groupName}". Total expense: ${split.amount} paid by ${split.paidByName}.`,
      createdAt: split.createdAt,
      updatedAt: split.updatedAt,
    };
  });

  return [...personal, ...formatted]
    .sort((a, b) => new Date((b as { date: Date }).date).getTime() - new Date((a as { date: Date }).date).getTime())
    .slice(0, DASHBOARD_TRANSACTION_LIMIT);
}

export async function getCalendarData(
  yearInput: unknown,
  monthInput: unknown
): Promise<ActionResult<Record<number, { expense: number }>>> {
  try {
    const userId = await requireUserId();
    const { year, month } = parseOrThrow(calendarSchema, { year: yearInput, month: monthInput });

    await connectDB();

    const uid = new mongoose.Types.ObjectId(userId);
    const startDate = new Date(year, month, 1);
    const endDate = endOfDay(new Date(year, month + 1, 0));

    const [expenses, splits] = await Promise.all([
      Expense.aggregate([
        { $match: { userId: uid, groupId: null, date: { $gte: startDate, $lte: endDate } } },
        {
          $group: {
            _id: { day: { $dayOfMonth: '$date' } },
            total: { $sum: '$amount' },
          },
        },
      ]),
      SplitExpense.aggregate([
        { $match: { 'participants.userId': uid, date: { $gte: startDate, $lte: endDate } } },
        { $unwind: '$participants' },
        { $match: { 'participants.userId': uid, 'participants.amount': { $gt: 0 } } },
        {
          $group: { _id: { day: { $dayOfMonth: '$date' } }, total: { $sum: '$participants.amount' } },
        },
      ]),
    ]);

    const dailyTotals: Record<number, { expense: number }> = {};
    const bucket = (day: number) => (dailyTotals[day] ??= { expense: 0 });

    for (const row of [...expenses, ...splits]) {
      const target = bucket(row._id.day);
      target.expense = round2(target.expense + row.total);
    }

    return ok(dailyTotals);
  } catch (error) {
    return toFailure(error, 'Could not load calendar data');
  }
}

// ─── Preferences ─────────────────────────────────────────────────────────────

export async function getSuggestions(
  fieldInput: unknown,
  queryInput: unknown
): Promise<ActionResult<string[]>> {
  try {
    const userId = await requireUserId();
    const field = parseOrThrow(suggestionFieldSchema, fieldInput) as
      | 'paidTo'
      | 'merchant'
      | 'reason';
    const query = typeof queryInput === 'string' ? queryInput.trim() : '';

    await connectDB();

    const prefs = (await UserPreferences.findOne({ userId }).lean()) as {
      frequentPeople?: string[];
      frequentMerchants?: string[];
      frequentReasons?: string[];
    } | null;

    if (!prefs) return ok([]);

    const source =
      field === 'paidTo' ? prefs.frequentPeople
      : field === 'merchant' ? prefs.frequentMerchants
      : prefs.frequentReasons;

    const items = source ?? [];
    if (!query) return ok(items.slice(0, 5));

    const needle = query.toLowerCase();
    return ok(items.filter((item) => item.toLowerCase().includes(needle)).slice(0, 5));
  } catch (error) {
    return toFailure(error, 'Could not load suggestions');
  }
}

export async function getUserPreferences(): Promise<ActionResult<Serializable | null>> {
  try {
    const userId = await requireUserId();

    await connectDB();

    const prefs = await UserPreferences.findOne({ userId }).lean();
    return ok(prefs ? (serialize(prefs) as Serializable) : null);
  } catch (error) {
    return toFailure(error, 'Could not load your preferences');
  }
}

export async function updateUserPreferences(input: unknown): Promise<ActionResult<Serializable>> {
  try {
    const userId = await requireUserId();
    const data = parseOrThrow(userPreferencesSchema, input);

    await connectDB();

    const prefs = await UserPreferences.findOneAndUpdate(
      { userId },
      { $set: data },
      { upsert: true, new: true }
    );

    revalidatePath('/profile');

    return ok(serialize(prefs.toObject()));
  } catch (error) {
    return toFailure(error, 'Could not save your preferences');
  }
}

export async function exportExpensesToCSV(): Promise<ActionResult<string>> {
  try {
    const userId = await requireUserId();

    await connectDB();

    const expenses = await Expense.find({ userId }).sort({ date: -1 }).lean();

    const headers = [
      'Date', 'Amount', 'Title', 'Category',
      'Paid To', 'Merchant', 'Payment Method', 'Card', 'Notes',
    ];

    // Every cell is quoted and formula-prefixed values are neutralised, so an
    // expense titled `=HYPERLINK(...)` opens as text rather than executing.
    const rows = expenses.map((e) =>
      [
        new Date(e.date as Date).toISOString().slice(0, 10),
        e.amount, e.title, e.category,
        e.paidTo, e.merchant, e.paymentMethod, e.card, e.notes,
      ]
        .map(escapeCsvField)
        .join(',')
    );

    return ok([headers.map(escapeCsvField).join(','), ...rows].join('\r\n'));
  } catch (error) {
    return toFailure(error, 'Could not export your data');
  }
}

// ─── Recurring ───────────────────────────────────────────────────────────────

export async function getRecurringExpenses(): Promise<ActionResult<Serializable[]>> {
  try {
    const userId = await requireUserId();

    await connectDB();

    const templates = await Expense.find({ userId, isRecurring: true, recurringParentId: null })
      .sort({ nextDueDate: 1 })
      .lean();

    return ok(serialize(templates) as Serializable[]);
  } catch (error) {
    return toFailure(error, 'Could not load recurring transactions');
  }
}

export async function toggleRecurringPause(expenseIdInput: unknown): Promise<ActionResult<Serializable>> {
  try {
    const userId = await requireUserId();
    const expenseId = parseOrThrow(objectId, expenseIdInput);

    await connectDB();

    const template = await Expense.findOne({ _id: expenseId, userId, isRecurring: true });
    if (!template) throw new ValidationError('Recurring transaction not found');

    template.isPaused = !template.isPaused;
    await template.save();

    revalidatePath('/recurring');
    revalidatePath('/');

    return ok(serialize(template.toObject()));
  } catch (error) {
    return toFailure(error, 'Could not update this recurring transaction');
  }
}

export async function deleteRecurring(
  expenseIdInput: unknown,
  deleteChildrenInput?: unknown
): Promise<ActionResult<null>> {
  try {
    const userId = await requireUserId();
    const { expenseId, deleteChildren } = parseOrThrow(recurringActionSchema, {
      expenseId: expenseIdInput,
      ...(deleteChildrenInput === undefined ? {} : { deleteChildren: deleteChildrenInput }),
    });

    await connectDB();

    const template = await Expense.findOne({ _id: expenseId, userId, isRecurring: true });
    if (!template) throw new ValidationError('Recurring transaction not found');

    if (deleteChildren) {
      // Scoped by userId so a template id alone cannot delete another
      // account's generated entries.
      await Expense.deleteMany({ recurringParentId: expenseId, userId });
    }

    await template.deleteOne();

    revalidatePath('/recurring');
    revalidatePath('/');
    revalidatePath('/history');

    return ok(null);
  } catch (error) {
    return toFailure(error, 'Could not delete this recurring transaction');
  }
}

export async function getUpcomingBills(daysAheadInput?: unknown): Promise<ActionResult<Serializable[]>> {
  try {
    const userId = await requireUserId();
    const daysAhead =
      typeof daysAheadInput === 'number' && Number.isInteger(daysAheadInput)
        ? Math.min(Math.max(daysAheadInput, 1), 365)
        : 7;

    await connectDB();

    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() + daysAhead);
    endOfDay(cutoff);

    // Overdue templates (nextDueDate in the past) are intentionally included.
    const bills = await Expense.find({
      userId,
      isRecurring: true,
      isPaused: false,
      recurringParentId: null,
      nextDueDate: { $ne: null, $lte: cutoff },
    })
      .sort({ nextDueDate: 1 })
      .limit(50)
      .lean();

    return ok(serialize(bills) as Serializable[]);
  } catch (error) {
    return toFailure(error, 'Could not load upcoming bills');
  }
}

/**
 * Materialises the caller's own due recurring transactions.
 *
 * This backs the "run now" button on the recurring page, which previously
 * called the cron endpoint from the browser with the shared cron secret in the
 * query string (`NEXT_PUBLIC_CRON_SECRET`, with a hard-coded fallback) — which
 * both published the secret to every visitor and let anyone trigger a run for
 * every account. The run is now authenticated and scoped to the caller.
 */
export async function processMyRecurringExpenses(): Promise<ActionResult<{ processed: number }>> {
  try {
    const userId = await requireUserId();

    const result = await processDueRecurringExpenses(new Date(), { userId });

    revalidatePath('/recurring');
    revalidatePath('/');
    revalidatePath('/history');

    return ok({ processed: result.processed });
  } catch (error) {
    return toFailure(error, 'Could not process your recurring transactions');
  }
}

// Note: the unscoped, all-accounts run lives in `lib/recurring.ts` and is driven
// exclusively by the authenticated cron route.
