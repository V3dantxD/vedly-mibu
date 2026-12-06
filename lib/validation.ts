import { z } from 'zod';
import { CATEGORIES, PAYMENT_METHODS, CURRENCIES } from '@/lib/constants';
import { MAX_AMOUNT, amountsEqual, sumBy } from '@/lib/money';

/**
 * Input schemas for every Server Action.
 *
 * Server Actions are public POST endpoints — TypeScript parameter types are
 * erased at runtime and provide no protection. Each action parses its input
 * here before touching the database, which is what actually prevents mass
 * assignment (a client sending `userId` to overwrite the session's), invalid
 * enums, and inconsistent split ledgers.
 *
 * Every object schema is strict: unknown keys are rejected rather than passed
 * through to Mongoose.
 */

// ─── Primitives ──────────────────────────────────────────────────────────────

export const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'Invalid id');

const categoryIds = CATEGORIES.map((c) => c.id) as readonly string[];
const paymentMethodIds = PAYMENT_METHODS.map((p) => p.id) as readonly string[];
const currencyCodes = CURRENCIES.map((c) => c.code) as readonly string[];

export const category = z
  .string()
  .trim()
  .refine((v) => categoryIds.includes(v), 'Unknown category');

export const paymentMethod = z
  .string()
  .trim()
  .refine((v) => paymentMethodIds.includes(v), 'Unknown payment method');

/** Amounts are positive, at most two decimals, and bounded. */
export const amount = z
  .number()
  .finite('Amount must be a number')
  .positive('Amount must be greater than 0')
  .max(MAX_AMOUNT, 'Amount is too large')
  .refine((v) => Number.isInteger(Math.round(v * 100)) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-6, {
    message: 'Amount cannot have more than 2 decimal places',
  });

/** A share of a split — may legitimately be zero when a member opts out. */
export const shareAmount = z
  .number()
  .finite('Amount must be a number')
  .nonnegative('Amount cannot be negative')
  .max(MAX_AMOUNT, 'Amount is too large');

export const recurringFrequency = z.enum(['daily', 'weekly', 'monthly', 'yearly']);

const shortText = (max: number, label: string) =>
  z.string().trim().max(max, `${label} must be ${max} characters or fewer`);

/** An ISO date string or anything `new Date()` accepts, bounded to sane years. */
export const dateString = z
  .string()
  .refine((v) => !Number.isNaN(new Date(v).getTime()), 'Invalid date')
  .refine((v) => {
    const year = new Date(v).getFullYear();
    return year >= 1970 && year <= 2200;
  }, 'Date is out of range');

export const email = z.email('Invalid email address').trim().toLowerCase();

export const phone = z
  .string()
  .trim()
  .min(4, 'Phone number is too short')
  .max(20, 'Phone number is too long')
  .regex(/^[+\d][\d\s\-()]*$/, 'Phone number contains invalid characters');

// ─── Expenses ────────────────────────────────────────────────────────────────

/** Shared field definitions; `create` requires them, `update` makes them optional. */
const expenseFields = z
  .object({
    amount,
    title: z.string().trim().min(1, 'Title is required').max(200, 'Title must be 200 characters or fewer'),
    category,
    paidTo: shortText(120, 'Paid to').optional(),
    reason: shortText(200, 'Reason').optional(),
    merchant: shortText(120, 'Merchant').optional(),
    paymentMethod,
    card: shortText(60, 'Card').optional(),
    date: dateString.optional(),
    notes: shortText(1000, 'Notes').optional(),
    isRecurring: z.boolean().optional(),
    recurringFrequency: recurringFrequency.optional(),
  })
  .strict();

export const createExpenseSchema = expenseFields.refine(
  (v) => !v.isRecurring || Boolean(v.recurringFrequency),
  { message: 'A recurring transaction needs a frequency', path: ['recurringFrequency'] }
);

export const updateExpenseSchema = expenseFields
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

export const expenseFiltersSchema = z
  .object({
    dateFrom: dateString.optional(),
    dateTo: dateString.optional(),
    category: category.optional(),
    // 'split' is a synthetic method used to isolate group expenses in the merged feed.
    paymentMethod: z.union([paymentMethod, z.literal('split')]).optional(),
    person: shortText(120, 'Person').optional(),
    search: shortText(200, 'Search').optional(),
    onlyRecurring: z.boolean().optional(),
    // 1000 is what the analytics page asks for in one shot; the history feed
    // pages at 50. Bounded either way so a crafted request cannot ask the
    // database for everything.
    limit: z.number().int().min(1).max(1000).optional(),
    skip: z.number().int().min(0).max(100_000).optional(),
  })
  .strict()
  .refine(
    (v) => !v.dateFrom || !v.dateTo || new Date(v.dateFrom) <= new Date(v.dateTo),
    { message: 'Start date must be before end date', path: ['dateTo'] }
  );

export const dashboardPeriodSchema = z.enum([
  'today',
  'this week',
  'this month',
  'this year',
  'all time',
  'jan', 'feb', 'mar', 'apr', 'may', 'jun',
  'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
]);

export const calendarSchema = z
  .object({
    year: z.number().int().min(1970).max(2200),
    month: z.number().int().min(0).max(11),
  })
  .strict();

export const suggestionFieldSchema = z.enum(['paidTo', 'merchant', 'reason']);

export const userPreferencesSchema = z
  .object({
    defaultPaymentMethod: paymentMethod.optional(),
    monthlyBudget: z.number().finite().nonnegative().max(MAX_AMOUNT).optional(),
    currency: z.string().trim().refine((v) => currencyCodes.includes(v), 'Unsupported currency').optional(),
    emailDigest: z.enum(['none', 'weekly', 'monthly']).optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

// ─── Groups ──────────────────────────────────────────────────────────────────

/** Bounded so a single request cannot mint hundreds of placeholder users or mails. */
export const MAX_GROUP_MEMBERS = 50;

export const createGroupSchema = z
  .object({
    name: z.string().trim().min(1, 'Group name is required').max(80, 'Group name must be 80 characters or fewer'),
    description: shortText(500, 'Description').optional(),
    creatorPhone: phone,
    members: z
      .array(z.object({ email, phone }).strict())
      .max(MAX_GROUP_MEMBERS - 1, `A group can have at most ${MAX_GROUP_MEMBERS} members`),
  })
  .strict();

export const splitParticipantSchema = z
  .object({
    userId: objectId,
    name: z.string().trim().min(1).max(120),
    amount: shareAmount,
  })
  .strict();

export const addSplitExpenseSchema = z
  .object({
    groupId: objectId,
    title: z.string().trim().min(1, 'Title is required').max(200, 'Title must be 200 characters or fewer'),
    amount,
    paidBy: objectId,
    participants: z
      .array(splitParticipantSchema)
      .min(1, 'A split needs at least one participant'),
    splitType: z.enum(['equal', 'percentage', 'shares', 'custom']),
    date: dateString.optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    // The shares must reconstruct the total, or every balance derived from this
    // record is silently wrong for the life of the group.
    const total = sumBy(value.participants, (p) => p.amount);
    if (!amountsEqual(total, value.amount)) {
      ctx.addIssue({
        code: 'custom',
        message: `Participant shares add up to ${total.toFixed(2)} but the expense is ${value.amount.toFixed(2)}`,
        path: ['participants'],
      });
    }

    const ids = value.participants.map((p) => p.userId);
    if (new Set(ids).size !== ids.length) {
      ctx.addIssue({
        code: 'custom',
        message: 'A participant appears more than once',
        path: ['participants'],
      });
    }
  });

export const settleDebtSchema = z
  .object({
    groupId: objectId,
    fromUser: objectId,
    toUser: objectId,
    amount,
    paymentMethod,
  })
  .strict()
  .refine((v) => v.fromUser !== v.toUser, {
    message: 'You cannot settle with yourself',
    path: ['toUser'],
  });

export const proposeMemberChangeSchema = z
  .object({
    groupId: objectId,
    type: z.enum(['add', 'remove']),
    email,
    phone: phone.optional(),
    name: shortText(120, 'Name').optional(),
  })
  .strict()
  .refine((v) => v.type !== 'add' || Boolean(v.phone), {
    message: 'Phone number is required to add a member',
    path: ['phone'],
  });

export const voteSchema = z
  .object({
    groupId: objectId,
    proposalId: objectId,
    vote: z.enum(['approve', 'reject']),
  })
  .strict();

export const proposeExpenseEditSchema = z
  .object({
    groupId: objectId,
    expenseId: objectId,
    newAmount: amount,
  })
  .strict();

export const groupProposalRefSchema = z
  .object({ groupId: objectId, proposalId: objectId })
  .strict();

export const recurringActionSchema = z
  .object({
    expenseId: objectId,
    deleteChildren: z.boolean().optional(),
  })
  .strict();

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Parses input, returning the first validation message on failure.
 * Actions surface that message to the user verbatim.
 */
export function parseInput<S extends z.ZodType>(
  schema: S,
  input: unknown
): { ok: true; data: z.infer<S> } | { ok: false; error: string } {
  const result = schema.safeParse(input);
  if (result.success) return { ok: true, data: result.data };

  const issue = result.error.issues[0];
  const field = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
  return { ok: false, error: `${field}${issue.message}` };
}
