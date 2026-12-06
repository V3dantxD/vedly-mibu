/**
 * Discriminated result type for Server Actions.
 *
 * Next.js replaces errors thrown inside Server Actions with a generic message
 * and a digest in production, so `throw new Error('Amount must be positive')`
 * reaches the browser as "An unexpected error occurred". Returning the failure
 * instead keeps validation messages intact.
 *
 * This module is isomorphic — safe to import from Client Components.
 */

export type ActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export function ok<T>(data: T): ActionResult<T> {
  return { ok: true, data };
}

export function fail(error: string): ActionResult<never> {
  return { ok: false, error };
}

/**
 * Thrown by `unwrap` on the client so existing `catch (err) { err.message }`
 * call sites keep working. Constructed in the browser, so it is never masked.
 */
export class ActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ActionError';
  }
}

/**
 * Unwraps an action result in a Client Component, throwing the server's
 * message on failure.
 *
 *   try {
 *     const group = unwrap(await createGroup(input));
 *   } catch (err) {
 *     toast.error(err.message); // the real validation message
 *   }
 */
export function unwrap<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new ActionError(result.error);
  return result.data;
}

/**
 * Unwraps to a fallback instead of throwing — for read paths where a failure
 * should render an empty state rather than an error boundary.
 */
export function unwrapOr<T>(result: ActionResult<T>, fallback: T): T {
  return result.ok ? result.data : fallback;
}

/**
 * The message to show the user for a caught error.
 *
 * Only `ActionError` carries a message the server deliberately made public;
 * anything else is an unexpected client-side fault whose message would be
 * meaningless (or leaky), so `fallback` is used instead.
 */
export function messageOf(error: unknown, fallback: string): string {
  return error instanceof ActionError ? error.message : fallback;
}
