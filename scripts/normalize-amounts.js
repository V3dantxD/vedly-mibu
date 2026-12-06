/* eslint-disable */
/**
 * One-off data hygiene: normalise every stored amount to exactly two decimals.
 *
 * WHY THIS EXISTS
 * ---------------
 * Amounts are stored as rupees in a BSON Double. Before `lib/money.ts` landed,
 * splits and edits were computed with plain floating-point arithmetic, so rows
 * can hold values like 33.333333333333336 or 99.99999999999999. All new writes
 * go through `round2`, but existing documents were never rewritten.
 *
 * This script only rounds — it does NOT change units. Amounts stay in rupees.
 * (Storing minor units would be a breaking schema change that reads 100× wrong
 * until every client is updated; `lib/money.ts` gets exactness by converting to
 * integer paise for the duration of each calculation instead.)
 *
 * It also re-reconciles group split participants so their shares add up to the
 * expense total to the paise, giving the residue to the largest share.
 *
 * USAGE
 * -----
 *   node --env-file=.env.local scripts/normalize-amounts.js          # dry run
 *   node --env-file=.env.local scripts/normalize-amounts.js --apply  # write
 *
 * TAKE A BACKUP FIRST:
 *   mongodump --uri="$MONGODB_URI" --db=mibu --out=./backup-$(date +%F)
 */

const mongoose = require('mongoose');

const APPLY = process.argv.includes('--apply');

const toPaise = (n) => Math.round(Number(n) * 100);
const fromPaise = (p) => p / 100;
const round2 = (n) => fromPaise(toPaise(n));

function reconcile(shares, total) {
  if (shares.length === 0) return shares;
  const paise = shares.map(toPaise);
  const drift = toPaise(total) - paise.reduce((sum, p) => sum + p, 0);
  if (drift !== 0) {
    let largest = 0;
    for (let i = 1; i < paise.length; i++) if (paise[i] > paise[largest]) largest = i;
    paise[largest] += drift;
  }
  return paise.map(fromPaise);
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');

  await mongoose.connect(uri, { dbName: process.env.MONGODB_DB_NAME || 'mibu' });
  const db = mongoose.connection.db;

  console.log(APPLY ? '=== APPLYING CHANGES ===' : '=== DRY RUN (no writes) ===');

  // ── Expenses ──────────────────────────────────────────────────────────────
  let expenseFixes = 0;
  for await (const doc of db.collection('expenses').find({})) {
    const fixed = round2(doc.amount);
    if (fixed === doc.amount) continue;

    expenseFixes++;
    console.log(`expense ${doc._id}: ${doc.amount} → ${fixed}`);
    if (APPLY) {
      await db.collection('expenses').updateOne({ _id: doc._id }, { $set: { amount: fixed } });
    }
  }

  // ── Split expenses and their participant shares ───────────────────────────
  let splitFixes = 0;
  for await (const doc of db.collection('splitexpenses').find({})) {
    const total = round2(doc.amount);
    const participants = doc.participants || [];
    const shares = reconcile(participants.map((p) => p.amount), total);

    const changed =
      total !== doc.amount || shares.some((amount, i) => amount !== participants[i].amount);
    if (!changed) continue;

    splitFixes++;
    console.log(
      `split ${doc._id}: total ${doc.amount} → ${total}, ` +
        `shares [${participants.map((p) => p.amount).join(', ')}] → [${shares.join(', ')}]`
    );

    if (APPLY) {
      await db.collection('splitexpenses').updateOne(
        { _id: doc._id },
        {
          $set: {
            amount: total,
            participants: participants.map((p, i) => ({ ...p, amount: shares[i] })),
          },
        }
      );
    }
  }

  // ── Settlements ───────────────────────────────────────────────────────────
  let settlementFixes = 0;
  for await (const doc of db.collection('settlements').find({})) {
    const fixed = round2(doc.amount);
    if (fixed === doc.amount) continue;

    settlementFixes++;
    console.log(`settlement ${doc._id}: ${doc.amount} → ${fixed}`);
    if (APPLY) {
      await db.collection('settlements').updateOne({ _id: doc._id }, { $set: { amount: fixed } });
    }
  }

  console.log(
    `\n${APPLY ? 'Updated' : 'Would update'}: ` +
      `${expenseFixes} expense(s), ${splitFixes} split(s), ${settlementFixes} settlement(s)`
  );

  if (!APPLY && expenseFixes + splitFixes + settlementFixes > 0) {
    console.log('Re-run with --apply to write these changes.');
  }

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
