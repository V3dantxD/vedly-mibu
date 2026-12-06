import 'server-only';

import { cache } from 'react';
import { getServerSession } from 'next-auth';
import type { HydratedDocument } from 'mongoose';

import { authOptions } from '@/lib/auth';
import connectDB from '@/lib/mongodb';
import Group from '@/models/Group';

/**
 * Data Access Layer.
 *
 * Every Server Action is an independently reachable POST endpoint — a check on
 * the page that renders the button does not protect the action behind it. These
 * helpers are the single place authentication and resource ownership are
 * decided, so an action cannot accidentally ship without one.
 *
 * Anything thrown here is an `AccessError`, whose message is safe to show the
 * user. Unexpected errors are never surfaced verbatim (see `toFailure`).
 */

/** An expected, user-facing failure: unauthenticated, forbidden, or not found. */
export class AccessError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AccessError';
  }
}

/** A failed input validation. Message is user-facing. */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

/**
 * The signed-in user's id, or null. Cached per request so multiple calls within
 * one action share a single session decode.
 */
export const getCurrentUserId = cache(async (): Promise<string | null> => {
  try {
    const session = await getServerSession(authOptions);
    const id = (session?.user as { id?: string } | undefined)?.id;
    return id ?? null;
  } catch (error) {
    console.error('[dal] failed to read session:', error);
    return null;
  }
});

/** The signed-in user's id, or throws. Start every mutating action with this. */
export async function requireUserId(): Promise<string> {
  const userId = await getCurrentUserId();
  if (!userId) {
    throw new AccessError('You need to be signed in to do that');
  }
  return userId;
}

type GroupDoc = HydratedDocument<{
  name: string;
  status: 'active' | 'closed';
  members: Array<{
    userId: { toString(): string };
    name: string;
    email: string;
    phone: string;
    avatar?: string;
    role: 'admin' | 'member';
  }>;
  pendingProposals: unknown[];
  createdBy: { toString(): string };
  save(): Promise<unknown>;
}>;

export interface GroupContext {
  userId: string;
  group: GroupDoc;
  /** The caller's own membership record. */
  member: GroupDoc['members'][number];
}

/**
 * Loads a group and proves the caller belongs to it.
 *
 * This is the check whose absence let any signed-in user propose members, vote
 * on, and close groups they had nothing to do with. Reach for it in *every*
 * group action rather than re-implementing the `.some()` scan.
 *
 * @param requireActive reject closed groups (for actions that write to the ledger)
 */
export async function requireGroupMember(
  groupId: string,
  { requireActive = false }: { requireActive?: boolean } = {}
): Promise<GroupContext> {
  const userId = await requireUserId();

  await connectDB();

  const group = (await Group.findById(groupId)) as GroupDoc | null;
  // Deliberately identical to the not-found message: a non-member should not be
  // able to distinguish "this group exists" from "it does not".
  if (!group) {
    throw new AccessError('Group not found');
  }

  const member = group.members.find((m) => m.userId.toString() === userId);
  if (!member) {
    throw new AccessError('Group not found');
  }

  if (requireActive && group.status === 'closed') {
    throw new AccessError('This group is closed. Re-open it to make changes.');
  }

  return { userId, group, member };
}

/** True when `candidateId` is a member of `group`. */
export function isGroupMember(group: GroupContext['group'], candidateId: string): boolean {
  return group.members.some((m) => m.userId.toString() === candidateId.toString());
}

/** Asserts membership of an *arbitrary* user, e.g. the payer of a split. */
export function assertGroupMember(
  group: GroupContext['group'],
  candidateId: string,
  label: string
): void {
  if (!isGroupMember(group, candidateId)) {
    throw new AccessError(`${label} must be a member of this group`);
  }
}

/**
 * Converts a thrown error into an `ActionResult` failure.
 *
 * `AccessError` and `ValidationError` are deliberate and their messages are
 * shown to the user. Anything else is a bug or an infrastructure fault: it is
 * logged server-side and replaced with `fallback`, so Mongo connection strings
 * and stack details never reach the browser.
 */
export function toFailure(error: unknown, fallback: string): { ok: false; error: string } {
  if (error instanceof AccessError || error instanceof ValidationError) {
    return { ok: false, error: error.message };
  }

  console.error(`[action] ${fallback}:`, error);
  return { ok: false, error: fallback };
}
