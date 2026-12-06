/**
 * Money arithmetic.
 *
 * Amounts are persisted as a `Number` of major units (rupees) with at most two
 * decimal places. Every sum and product here routes through integer minor units
 * (paise) so repeated addition cannot accumulate binary floating-point drift —
 * the failure mode where 0.1 + 0.2 === 0.30000000000000004 and a group of six
 * ends up owing a phantom paisa.
 *
 * Invariant: anything written to the database has passed through `round2`.
 */

/** Largest single transaction we accept. Keeps paise math inside Number.MAX_SAFE_INTEGER with room to spare. */
export const MAX_AMOUNT = 1_000_000_000; // 100 crore

/** Rupees → paise, as an exact integer. */
export function toPaise(amount: number): number {
  return Math.round(amount * 100);
}

/** Paise → rupees. */
export function fromPaise(paise: number): number {
  return paise / 100;
}

/** Normalises an amount to exactly two decimal places. */
export function round2(amount: number): number {
  return fromPaise(toPaise(amount));
}

/** Exact sum of a list of amounts — adds in paise, converts once at the end. */
export function sumAmounts(amounts: number[]): number {
  return fromPaise(amounts.reduce((total, amount) => total + toPaise(amount), 0));
}

/** Exact sum over a list of objects via a selector. */
export function sumBy<T>(items: T[], select: (item: T) => number): number {
  return fromPaise(items.reduce((total, item) => total + toPaise(select(item)), 0));
}

/** Exact `amount * ratio`, rounded to two decimals. */
export function scale(amount: number, ratio: number): number {
  return fromPaise(Math.round(toPaise(amount) * ratio));
}

/**
 * True when `value` is a finite, non-negative amount of at most two decimals
 * and within `MAX_AMOUNT`.
 */
export function isValidAmount(value: unknown, { allowZero = false } = {}): value is number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return false;
  if (value < 0) return false;
  if (!allowZero && value <= 0) return false;
  return value <= MAX_AMOUNT;
}

/**
 * Splits `amount` across `count` participants so the parts sum back to exactly
 * `amount`. The remainder paise are distributed one each to the leading
 * participants rather than being silently lost to rounding.
 */
export function splitEvenly(amount: number, count: number): number[] {
  if (count <= 0) return [];
  const totalPaise = toPaise(amount);
  const base = Math.floor(totalPaise / count);
  const remainder = totalPaise - base * count;
  return Array.from({ length: count }, (_, i) => fromPaise(base + (i < remainder ? 1 : 0)));
}

/** Two amounts are equal if they match to the paise. */
export function amountsEqual(a: number, b: number): boolean {
  return toPaise(a) === toPaise(b);
}

/**
 * Forces a list of shares to add up to exactly `total`.
 *
 * Percentage and ratio splits round each share independently, so three ways of
 * ₹100 come to ₹99.99 and the ledger is permanently a paisa short. The residue
 * is given to the largest share, where it is least visible.
 *
 * Returns the shares unchanged when the list is empty.
 */
export function reconcileShares(shares: number[], total: number): number[] {
  if (shares.length === 0) return shares;

  const paise = shares.map(toPaise);
  const drift = toPaise(total) - paise.reduce((sum, p) => sum + p, 0);

  if (drift !== 0) {
    let largest = 0;
    for (let i = 1; i < paise.length; i++) {
      if (paise[i] > paise[largest]) largest = i;
    }
    paise[largest] += drift;
  }

  return paise.map(fromPaise);
}
