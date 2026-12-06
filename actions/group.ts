'use server';

import { revalidatePath } from 'next/cache';
import type { z } from 'zod';

import connectDB from '@/lib/mongodb';
import Group from '@/models/Group';
import SplitExpense from '@/models/SplitExpense';
import Settlement from '@/models/Settlement';
import User from '@/models/User';
import UserPreferences from '@/models/UserPreferences';
import type { DebtRelation, GroupBalance } from '@/types';
import { sendGroupInviteEmail, sendGroupCreatedEmail } from '@/lib/mail';
import {
  requireUserId,
  requireGroupMember,
  toFailure,
  AccessError,
  ValidationError,
  type GroupContext,
} from '@/lib/dal';
import { ok, type ActionResult } from '@/lib/action-result';
import { round2, sumBy, scale, toPaise, fromPaise, reconcileShares } from '@/lib/money';
import {
  parseInput,
  objectId,
  email as emailSchema,
  createGroupSchema,
  addSplitExpenseSchema,
  settleDebtSchema,
  proposeMemberChangeSchema,
  voteSchema,
  proposeExpenseEditSchema,
  groupProposalRefSchema,
  MAX_GROUP_MEMBERS,
} from '@/lib/validation';

/**
 * Group actions.
 *
 * Every entry point goes through `requireGroupMember` before it reads or writes
 * anything. Previously several of these — proposing member changes, voting, and
 * closing a group — only checked that *someone* was signed in, so any account
 * could reshape or shut down a group it had never joined given only its id.
 */

type Serializable = Record<string, unknown>;

function serialize<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function parseOrThrow<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = parseInput(schema, input);
  if (!result.ok) throw new ValidationError(result.error);
  return result.data;
}

/* eslint-disable @typescript-eslint/no-explicit-any -- Mongoose subdocuments are untyped here. */
type AnyDoc = any;

// ─── Creating a group ────────────────────────────────────────────────────────

export async function createGroup(input: unknown): Promise<ActionResult<Serializable>> {
  try {
    const userId = await requireUserId();
    const data = parseOrThrow(createGroupSchema, input);

    await connectDB();

    const creator = await User.findById(userId);
    if (!creator) throw new AccessError('User not found');

    const creatorEmail = creator.email.toLowerCase().trim();

    const phones = [data.creatorPhone, ...data.members.map((m) => m.phone)];
    if (new Set(phones).size !== phones.length) {
      throw new ValidationError('Duplicate phone numbers are not allowed in the group');
    }

    const emails = [creatorEmail, ...data.members.map((m) => m.email)];
    if (new Set(emails).size !== emails.length) {
      throw new ValidationError('Duplicate emails are not allowed in the group');
    }

    creator.phone = data.creatorPhone;
    await creator.save();

    const membersList: Array<{
      userId: unknown;
      name: string;
      email: string;
      phone: string;
      avatar: string;
      role: 'admin' | 'member';
    }> = [
      {
        userId: creator._id,
        name: creator.name,
        email: creator.email,
        phone: data.creatorPhone,
        avatar: creator.avatar || '',
        role: 'admin',
      },
    ];

    const invites: Array<Promise<unknown>> = [];

    for (const member of data.members) {
      if (member.email === creatorEmail) continue;

      const { user, isNew } = await findOrCreatePlaceholderUser(member.email, member.phone);

      membersList.push({
        userId: user._id,
        name: user.name,
        email: user.email,
        phone: member.phone,
        avatar: user.avatar || '',
        role: 'member',
      });

      invites.push(
        isNew
          ? sendGroupInviteEmail(member.email, data.name, creator.name)
          : sendGroupCreatedEmail(member.email, data.name, creator.name, false)
      );
    }

    const group = await Group.create({
      name: data.name,
      description: data.description || '',
      members: membersList,
      createdBy: userId,
      status: 'active',
      pendingProposals: [],
    });

    invites.push(sendGroupCreatedEmail(creator.email, data.name, creator.name, true));

    // Awaited because a serverless function is frozen the moment it returns;
    // a floating promise here would drop the mail.
    await Promise.allSettled(invites);

    revalidatePath('/groups');
    return ok(serialize(group.toObject()));
  } catch (error) {
    return toFailure(error, 'Could not create this group');
  }
}

/**
 * Resolves an invitee to a user record, minting a placeholder account when they
 * have not signed up yet. Bounded by the member cap on `createGroupSchema`, so
 * one request cannot mass-create accounts.
 */
async function findOrCreatePlaceholderUser(
  normalizedEmail: string,
  phone: string
): Promise<{ user: AnyDoc; isNew: boolean }> {
  const existing = await User.findOne({ email: normalizedEmail });

  if (existing) {
    if (!existing.phone) {
      existing.phone = phone;
      await existing.save();
    }
    return { user: existing, isNew: false };
  }

  const namePrefix = normalizedEmail.split('@')[0];
  const user = await User.create({
    name: namePrefix.charAt(0).toUpperCase() + namePrefix.slice(1),
    email: normalizedEmail,
    phone,
    // Sentinel, not a credential: sign-in is Google-only, and this marks the
    // account as never having been claimed.
    password: 'placeholder-account',
    avatar: '',
    currency: 'INR',
  });

  await UserPreferences.create({
    userId: user._id,
    frequentPeople: [],
    frequentMerchants: [],
    frequentReasons: [],
    frequentCards: [],
    monthlyBudget: 0,
  });

  return { user, isNew: true };
}

// ─── Reading groups ──────────────────────────────────────────────────────────

export async function getGroups(): Promise<ActionResult<Serializable[]>> {
  try {
    const userId = await requireUserId();

    await connectDB();

    const groups = await Group.find({ 'members.userId': userId }).sort({ createdAt: -1 }).lean();
    const groupIds = groups.map((g) => g._id);

    const [allExpenses, allSettlements] = await Promise.all([
      SplitExpense.find({ groupId: { $in: groupIds } }).lean(),
      Settlement.find({ groupId: { $in: groupIds }, status: 'completed' }).lean(),
    ]);

    const expensesByGroup = groupBy(allExpenses, (e) => e.groupId.toString());
    const settlementsByGroup = groupBy(allSettlements, (s) => s.groupId.toString());

    const groupsWithDetails = groups.map((group) => {
      const gid = group._id.toString();
      const expenses = expensesByGroup.get(gid) ?? [];
      const settlements = settlementsByGroup.get(gid) ?? [];

      const totalExpenses = sumBy(expenses, (e: AnyDoc) => e.amount);
      const spent = sumBy(
        expenses.filter((e: AnyDoc) => e.paidBy.toString() === userId),
        (e: AnyDoc) => e.amount
      );
      const share = sumBy(expenses, (e: AnyDoc) => {
        const mine = e.participants.find((p: AnyDoc) => p.userId.toString() === userId);
        return mine ? mine.amount : 0;
      });
      const paid = sumBy(
        settlements.filter((s: AnyDoc) => s.fromUser.toString() === userId),
        (s: AnyDoc) => s.amount
      );
      const received = sumBy(
        settlements.filter((s: AnyDoc) => s.toUser.toString() === userId),
        (s: AnyDoc) => s.amount
      );

      return {
        ...group,
        totalExpenses,
        userNetBalance: fromPaise(toPaise(spent) - toPaise(share) + toPaise(paid) - toPaise(received)),
      };
    });

    return ok(serialize(groupsWithDetails) as Serializable[]);
  } catch (error) {
    return toFailure(error, 'Could not load your groups');
  }
}

function groupBy<T>(items: T[], key: (item: T) => string): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const k = key(item);
    const bucket = map.get(k);
    if (bucket) bucket.push(item);
    else map.set(k, [item]);
  }
  return map;
}

export async function getGroupById(groupIdInput: unknown): Promise<
  ActionResult<{
    group: Serializable;
    expenses: Serializable[];
    settlements: Serializable[];
    pendingSettlements: Serializable[];
    balances: GroupBalance[];
    debts: DebtRelation[];
    totalExpenses: number;
  }>
> {
  try {
    const groupId = parseOrThrow(objectId, groupIdInput);
    const { group } = await requireGroupMember(groupId);

    const [expenses, settlements, pendingSettlements] = await Promise.all([
      SplitExpense.find({ groupId }).sort({ date: -1 }).lean(),
      Settlement.find({ groupId, status: 'completed' }).lean(),
      Settlement.find({ groupId, status: 'pending' }).lean(),
    ]);

    const balances = computeBalances(group, expenses, settlements);

    return ok({
      group: serialize(group.toObject()) as Serializable,
      expenses: serialize(expenses) as Serializable[],
      settlements: serialize(settlements) as Serializable[],
      pendingSettlements: serialize(pendingSettlements) as Serializable[],
      balances,
      debts: settleUp(balances),
      totalExpenses: sumBy(expenses, (e: AnyDoc) => e.amount),
    });
  } catch (error) {
    return toFailure(error, 'Could not load this group');
  }
}

function computeBalances(
  group: GroupContext['group'],
  expenses: AnyDoc[],
  settlements: AnyDoc[]
): GroupBalance[] {
  // Accumulated in paise; converted once at the end so a group with dozens of
  // uneven splits cannot drift by a fraction of a rupee.
  const ledger = new Map<
    string,
    { userName: string; spent: number; share: number; paid: number; received: number }
  >();

  for (const member of group.members) {
    ledger.set(member.userId.toString(), {
      userName: member.name,
      spent: 0,
      share: 0,
      paid: 0,
      received: 0,
    });
  }

  for (const expense of expenses) {
    const payer = ledger.get(expense.paidBy.toString());
    if (payer) payer.spent += toPaise(expense.amount);

    for (const participant of expense.participants) {
      const entry = ledger.get(participant.userId.toString());
      if (entry) entry.share += toPaise(participant.amount);
    }
  }

  for (const settlement of settlements) {
    const from = ledger.get(settlement.fromUser.toString());
    const to = ledger.get(settlement.toUser.toString());
    if (from) from.paid += toPaise(settlement.amount);
    if (to) to.received += toPaise(settlement.amount);
  }

  return [...ledger.entries()].map(([userId, b]) => ({
    userId,
    userName: b.userName,
    spent: fromPaise(b.spent),
    share: fromPaise(b.share),
    totalPaid: fromPaise(b.spent),
    totalOwed: fromPaise(b.share),
    netBalance: fromPaise(b.spent - b.share + b.paid - b.received),
    settlementsPaid: fromPaise(b.paid),
    settlementsReceived: fromPaise(b.received),
  }));
}

/** Greedy debt simplification: each debtor pays creditors until square. */
function settleUp(balances: GroupBalance[]): DebtRelation[] {
  const debts: DebtRelation[] = [];
  const debtors = balances.filter((b) => b.netBalance < 0).map((b) => ({ ...b }));
  const creditors = balances.filter((b) => b.netBalance > 0).map((b) => ({ ...b }));

  for (const debtor of debtors) {
    let remaining = toPaise(Math.abs(debtor.netBalance));

    for (const creditor of creditors) {
      if (remaining <= 0) break;

      const available = toPaise(creditor.netBalance);
      if (available <= 0) continue;

      const transfer = Math.min(remaining, available);
      debts.push({
        from: debtor.userId,
        fromName: debtor.userName,
        to: creditor.userId,
        toName: creditor.userName,
        amount: fromPaise(transfer),
      });

      remaining -= transfer;
      creditor.netBalance = fromPaise(available - transfer);
    }
  }

  return debts;
}

// ─── Split expenses ──────────────────────────────────────────────────────────

export async function addSplitExpense(input: unknown): Promise<ActionResult<Serializable>> {
  try {
    const data = parseOrThrow(addSplitExpenseSchema, input);
    const { group } = await requireGroupMember(data.groupId, { requireActive: true });

    const payer = group.members.find((m) => m.userId.toString() === data.paidBy);
    if (!payer) throw new AccessError('The payer must be a member of this group');

    // Every participant is resolved against the live membership list. Names come
    // from the group record rather than the request body, so a split cannot be
    // attributed to an outsider or filed under a forged display name.
    const participants = data.participants.map((p) => {
      const member = group.members.find((m) => m.userId.toString() === p.userId);
      if (!member) throw new AccessError('Every participant must be a member of this group');
      return { userId: member.userId, name: member.name, amount: round2(p.amount) };
    });

    const splitExpense = await SplitExpense.create({
      groupId: data.groupId,
      title: data.title,
      amount: round2(data.amount),
      paidBy: payer.userId,
      paidByName: payer.name,
      participants,
      splitType: data.splitType,
      date: data.date ? new Date(data.date) : new Date(),
      expenseId: null,
    });

    revalidatePath(`/groups/${data.groupId}`);
    revalidatePath('/groups');
    revalidatePath('/');

    return ok(serialize(splitExpense.toObject()));
  } catch (error) {
    return toFailure(error, 'Could not add this expense');
  }
}

// ─── Settlements ─────────────────────────────────────────────────────────────

export async function settleDebt(input: unknown): Promise<ActionResult<Serializable>> {
  try {
    const data = parseOrThrow(settleDebtSchema, input);
    const { group, userId, member } = await requireGroupMember(data.groupId);

    if (data.fromUser !== userId) {
      throw new AccessError('You can only settle your own debts');
    }

    const recipient = group.members.find((m) => m.userId.toString() === data.toUser);
    if (!recipient) throw new AccessError('The recipient must be a member of this group');

    const existingPending = await Settlement.findOne({
      groupId: data.groupId,
      fromUser: data.fromUser,
      toUser: data.toUser,
      status: 'pending',
    });

    if (existingPending) {
      throw new ValidationError(
        'There is already a pending settlement confirmation between these members.'
      );
    }

    const settlement = await Settlement.create({
      groupId: data.groupId,
      fromUser: member.userId,
      fromUserName: member.name,
      toUser: recipient.userId,
      toUserName: recipient.name,
      amount: round2(data.amount),
      paymentMethod: data.paymentMethod,
      status: 'pending',
      date: new Date(),
    });

    revalidatePath(`/groups/${data.groupId}`);
    return ok(serialize(settlement.toObject()));
  } catch (error) {
    return toFailure(error, 'Could not record this settlement');
  }
}

export async function confirmSettlement(settlementIdInput: unknown): Promise<ActionResult<Serializable>> {
  try {
    const userId = await requireUserId();
    const settlementId = parseOrThrow(objectId, settlementIdInput);

    await connectDB();

    const settlement = await Settlement.findById(settlementId);
    if (!settlement) throw new AccessError('Settlement not found');

    // Only the person owed the money can acknowledge receiving it.
    if (settlement.toUser.toString() !== userId) {
      throw new AccessError('Only the recipient can confirm this payment');
    }
    if (settlement.status !== 'pending') {
      throw new ValidationError('This settlement has already been resolved');
    }

    settlement.status = 'completed';
    await settlement.save();

    revalidatePath(`/groups/${settlement.groupId}`);
    return ok(serialize(settlement.toObject()));
  } catch (error) {
    return toFailure(error, 'Could not confirm this settlement');
  }
}

// ─── Proposals ───────────────────────────────────────────────────────────────

/**
 * Approvals are stored as a raw id list, so a stale entry (a member who has
 * since been removed) would otherwise keep counting toward consensus. Only ids
 * that are members *right now* — and, where relevant, that are eligible to vote
 * — are tallied.
 */
function countMemberApprovals(
  group: GroupContext['group'],
  proposal: AnyDoc,
  { excludeUserId }: { excludeUserId?: string | null } = {}
): { approved: number; eligible: number } {
  const eligible = group.members.filter(
    (m) => !excludeUserId || m.userId.toString() !== excludeUserId
  );

  const approvals = new Set<string>(
    (proposal.approvals ?? []).map((id: AnyDoc) => id.toString())
  );

  return {
    approved: eligible.filter((m) => approvals.has(m.userId.toString())).length,
    eligible: eligible.length,
  };
}

/** Small groups need unanimity; larger ones a simple majority. */
function getRequiredApprovalsForClose(memberCount: number): number {
  if (memberCount <= 4) return memberCount;
  return Math.floor(memberCount / 2) + 1;
}

export async function proposeGroupMemberChange(input: unknown): Promise<ActionResult<Serializable>> {
  try {
    const data = parseOrThrow(proposeMemberChangeSchema, input);
    // The check that was missing: without it any signed-in account could add
    // itself — or anyone else — to a group it had never been part of.
    const { group, userId } = await requireGroupMember(data.groupId, { requireActive: true });

    if (group.members.length >= MAX_GROUP_MEMBERS && data.type === 'add') {
      throw new ValidationError(`A group can have at most ${MAX_GROUP_MEMBERS} members`);
    }

    const isAlreadyMember = group.members.some((m) => m.email.toLowerCase() === data.email);
    if (data.type === 'add' && isAlreadyMember) {
      throw new ValidationError('User is already a member of this group');
    }
    if (data.type === 'remove' && !isAlreadyMember) {
      throw new ValidationError('User is not a member of this group');
    }

    const phone = data.phone ?? '';

    if (data.type === 'add' && group.members.some((m) => m.phone === phone)) {
      throw new ValidationError('A member with this phone number is already in the group');
    }

    let targetUser: AnyDoc = null;
    let isNewUser = false;

    if (data.type === 'add') {
      const resolved = await findOrCreatePlaceholderUser(data.email, phone);
      targetUser = resolved.user;
      isNewUser = resolved.isNew;
    }

    group.pendingProposals.push({
      type: data.type,
      email: data.email,
      phone,
      name: data.type === 'add' ? targetUser?.name || data.name || '' : '',
      requestedBy: userId,
      approvals: [userId], // The proposer's own vote.
      rejections: [],
      status: 'pending',
    } as never);

    // A solo group has nobody left to consult.
    if (group.members.length <= 1) {
      const proposal = group.pendingProposals[group.pendingProposals.length - 1] as AnyDoc;
      proposal.status = 'approved';

      if (data.type === 'add' && targetUser) {
        (group.members as AnyDoc).push({
          userId: targetUser._id,
          name: targetUser.name,
          email: targetUser.email,
          phone,
          avatar: targetUser.avatar || '',
          role: 'member',
        });

        const actor = await User.findById(userId);
        const actorName = actor?.name || 'Admin';
        await (isNewUser
          ? sendGroupInviteEmail(data.email, group.name, actorName)
          : sendGroupCreatedEmail(data.email, group.name, actorName, false));
      } else if (data.type === 'remove') {
        group.members = group.members.filter((m) => m.email.toLowerCase() !== data.email);
      }
    }

    await group.save();
    revalidatePath(`/groups/${data.groupId}`);

    return ok(serialize(group.toObject()));
  } catch (error) {
    return toFailure(error, 'Could not create this proposal');
  }
}

export async function voteOnProposal(input: unknown): Promise<ActionResult<Serializable>> {
  try {
    const data = parseOrThrow(voteSchema, input);
    const { group, userId } = await requireGroupMember(data.groupId);

    const proposal = (group.pendingProposals as AnyDoc).id(data.proposalId);
    if (!proposal) throw new ValidationError('Proposal not found');
    if (proposal.status !== 'pending') throw new ValidationError('Proposal is no longer pending');
    if (proposal.requestedBy.toString() === userId) {
      throw new ValidationError('You cannot vote on your own proposal');
    }

    // Re-voting replaces the previous vote rather than stacking onto it.
    proposal.approvals = (proposal.approvals ?? []).filter(
      (id: AnyDoc) => id.toString() !== userId
    );
    proposal.rejections = (proposal.rejections ?? []).filter(
      (id: AnyDoc) => id.toString() !== userId
    );

    if (data.vote === 'approve') {
      proposal.approvals.push(userId);
    } else {
      proposal.rejections.push(userId);
      proposal.status = 'rejected';
    }

    if (proposal.status === 'pending') {
      await applyIfApproved(group, proposal);
    }

    await group.save();
    revalidatePath(`/groups/${data.groupId}`);

    return ok(serialize(group.toObject()));
  } catch (error) {
    return toFailure(error, 'Could not record your vote');
  }
}

/** Tallies a pending proposal and, if consensus is met, enacts it. */
async function applyIfApproved(group: GroupContext['group'], proposal: AnyDoc): Promise<void> {
  switch (proposal.type) {
    case 'close':
    case 'reopen': {
      const { approved } = countMemberApprovals(group, proposal);
      if (approved >= getRequiredApprovalsForClose(group.members.length)) {
        proposal.status = 'approved';
        group.status = proposal.type === 'close' ? 'closed' : 'active';
      }
      return;
    }

    case 'edit_expense': {
      const { approved, eligible } = countMemberApprovals(group, proposal);
      if (approved < eligible) return;

      proposal.status = 'approved';
      await applyExpenseEdit(proposal);
      return;
    }

    case 'remove': {
      // The member being removed does not get a say in their own removal.
      const target = group.members.find(
        (m) => m.email.toLowerCase() === String(proposal.email).toLowerCase()
      );
      const { approved, eligible } = countMemberApprovals(group, proposal, {
        excludeUserId: target ? target.userId.toString() : null,
      });

      if (approved >= Math.floor(eligible / 2) + 1) {
        proposal.status = 'approved';
        group.members = group.members.filter(
          (m) => m.email.toLowerCase() !== String(proposal.email).toLowerCase()
        );
      }
      return;
    }

    case 'add': {
      const { approved, eligible } = countMemberApprovals(group, proposal);
      if (approved < eligible) return;

      if (group.members.length >= MAX_GROUP_MEMBERS) {
        throw new ValidationError(`A group can have at most ${MAX_GROUP_MEMBERS} members`);
      }

      const targetUser = await User.findOne({ email: String(proposal.email).toLowerCase() });
      if (!targetUser) return;

      proposal.status = 'approved';
      (group.members as AnyDoc).push({
        userId: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        phone: proposal.phone || targetUser.phone || '',
        avatar: targetUser.avatar || '',
        role: 'member',
      });

      const requester = await User.findById(proposal.requestedBy);
      const requesterName = requester?.name || 'Admin';
      const isNewUser = targetUser.password === 'placeholder-account';

      await (isNewUser
        ? sendGroupInviteEmail(targetUser.email, group.name, requesterName)
        : sendGroupCreatedEmail(targetUser.email, group.name, requesterName, false));
      return;
    }

    default:
      return;
  }
}

/**
 * Rescales an approved expense edit.
 *
 * Shares are recomputed in paise and any rounding remainder is handed to the
 * largest share, so the participant amounts still add up to the new total. The
 * previous version rounded each share independently, which could leave the
 * split short or over by a paisa and quietly corrupt every balance derived
 * from it.
 */
async function applyExpenseEdit(proposal: AnyDoc): Promise<void> {
  const expense = await SplitExpense.findById(proposal.expenseId);
  if (!expense || !proposal.newAmount || proposal.newAmount <= 0) return;

  const newAmount = round2(proposal.newAmount);
  const oldAmount = expense.amount;

  const participants = expense.participants.map((p: AnyDoc) => p.toObject());

  if (oldAmount > 0) {
    const ratio = newAmount / oldAmount;
    const rescaled = reconcileShares(
      participants.map((p: AnyDoc) => scale(p.amount, ratio)),
      newAmount
    );
    participants.forEach((p: AnyDoc, i: number) => {
      p.amount = rescaled[i];
    });
  }

  expense.amount = newAmount;
  expense.participants = participants;
  await expense.save();
}

export async function closeGroup(groupIdInput: unknown): Promise<ActionResult<Serializable>> {
  return proposeStatusChange(groupIdInput, 'close');
}

export async function reopenGroup(groupIdInput: unknown): Promise<ActionResult<Serializable>> {
  return proposeStatusChange(groupIdInput, 'reopen');
}

async function proposeStatusChange(
  groupIdInput: unknown,
  type: 'close' | 'reopen'
): Promise<ActionResult<Serializable>> {
  try {
    const groupId = parseOrThrow(objectId, groupIdInput);
    // `closeGroup` previously ran with no membership check at all.
    const { group, userId } = await requireGroupMember(groupId);

    if (type === 'close' && group.status === 'closed') {
      throw new ValidationError('Group is already closed');
    }
    if (type === 'reopen' && group.status !== 'closed') {
      throw new ValidationError('Group is not closed');
    }

    const alreadyPending = (group.pendingProposals as AnyDoc[]).some(
      (p: AnyDoc) => p.type === type && p.status === 'pending'
    );
    if (alreadyPending) {
      throw new ValidationError(
        `There is already a pending proposal to ${type === 'close' ? 'close' : 're-open'} this group`
      );
    }

    group.pendingProposals.push({
      type,
      requestedBy: userId,
      approvals: [userId],
      rejections: [],
      status: 'pending',
    } as never);

    const proposal = group.pendingProposals[group.pendingProposals.length - 1] as AnyDoc;
    await applyIfApproved(group, proposal);

    await group.save();
    revalidatePath(`/groups/${groupId}`);
    revalidatePath('/groups');

    return ok(serialize(group.toObject()));
  } catch (error) {
    return toFailure(error, `Could not ${type} this group`);
  }
}

export async function proposeExpenseEdit(input: unknown): Promise<ActionResult<Serializable>> {
  try {
    const data = parseOrThrow(proposeExpenseEditSchema, input);
    const { group, userId } = await requireGroupMember(data.groupId, { requireActive: true });

    const expense = await SplitExpense.findById(data.expenseId);
    if (!expense) throw new ValidationError('Expense not found');
    if (expense.groupId.toString() !== data.groupId) {
      throw new ValidationError('Expense does not belong to this group');
    }

    const alreadyPending = (group.pendingProposals as AnyDoc[]).some(
      (p: AnyDoc) =>
        p.type === 'edit_expense' &&
        p.expenseId?.toString() === data.expenseId &&
        p.status === 'pending'
    );
    if (alreadyPending) {
      throw new ValidationError('There is already a pending edit proposal for this expense');
    }

    group.pendingProposals.push({
      type: 'edit_expense',
      expenseId: data.expenseId,
      expenseTitle: expense.title,
      currentAmount: expense.amount,
      newAmount: round2(data.newAmount),
      requestedBy: userId,
      approvals: [userId],
      rejections: [],
      status: 'pending',
    } as never);

    const proposal = group.pendingProposals[group.pendingProposals.length - 1] as AnyDoc;
    await applyIfApproved(group, proposal);

    await group.save();
    revalidatePath(`/groups/${data.groupId}`);

    return ok(serialize(group.toObject()));
  } catch (error) {
    return toFailure(error, 'Could not propose this edit');
  }
}

export async function cancelProposal(input: unknown): Promise<ActionResult<Serializable>> {
  try {
    const data = parseOrThrow(groupProposalRefSchema, input);
    const { group, userId } = await requireGroupMember(data.groupId);

    const proposal = (group.pendingProposals as AnyDoc).id(data.proposalId);
    if (!proposal) throw new ValidationError('Proposal not found');
    if (proposal.status !== 'pending') throw new ValidationError('Proposal is no longer pending');
    if (proposal.requestedBy.toString() !== userId) {
      throw new AccessError('You are not authorized to cancel this proposal');
    }

    proposal.status = 'rejected';

    await group.save();
    revalidatePath(`/groups/${data.groupId}`);

    return ok(serialize(group.toObject()));
  } catch (error) {
    return toFailure(error, 'Could not cancel this proposal');
  }
}

/** Used by the invite form to show whether an address already has an account. */
export async function checkUserExists(emailInput: unknown): Promise<ActionResult<boolean>> {
  try {
    await requireUserId();
    const address = parseOrThrow(emailSchema, emailInput);

    await connectDB();

    const user = await User.findOne({ email: address }).select('_id').lean();
    return ok(Boolean(user));
  } catch (error) {
    return toFailure(error, 'Could not check that email address');
  }
}
