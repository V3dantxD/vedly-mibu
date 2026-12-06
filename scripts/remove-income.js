/* eslint-disable */
/**
 * One-off migration: retire income tracking.
 *
 * WHY THIS EXISTS
 * ---------------
 * Every transaction used to carry a `type` discriminator of 'expense' or
 * 'income'. The app now tracks spending only, and `models/Expense.ts` no longer
 * declares the field at all.
 *
 * Leaving the old rows in place would be worse than deleting them: with `type`
 * gone from the schema, a stored income document is indistinguishable from an
 * expense, so every total, chart and digest would silently count last month's
 * salary as money spent.
 *
 * Two passes:
 *   1. Delete `expenses` where type is 'income' — recurring income templates and
 *      the child rows they generated go with them.
 *   2. `$unset` `type` on whatever remains, since nothing reads it now.
 *
 * USAGE
 * -----
 *   node --env-file=.env.local scripts/remove-income.js          # dry run
 *   node --env-file=.env.local scripts/remove-income.js --apply  # write
 *
 * TAKE A BACKUP FIRST — this deletes documents:
 *   mongodump --uri="$MONGODB_URI" --db=mibu --out=./backup-$(date +%F)
 */

const mongoose = require('mongoose');

const APPLY = process.argv.includes('--apply');

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set');

  await mongoose.connect(uri, { dbName: process.env.MONGODB_DB_NAME || 'mibu' });
  const db = mongoose.connection.db;
  const expenses = db.collection('expenses');

  console.log(APPLY ? '=== APPLYING CHANGES ===' : '=== DRY RUN (no writes) ===');

  // ── Income documents ──────────────────────────────────────────────────────
  let incomeCount = 0;
  let recurringTemplates = 0;

  for await (const doc of expenses.find({ type: 'income' })) {
    incomeCount++;
    if (doc.isRecurring && !doc.recurringParentId) recurringTemplates++;

    const date = doc.date ? new Date(doc.date).toISOString().slice(0, 10) : 'no date';
    console.log(`income ${doc._id}: ${date} · ${doc.category} · ${doc.amount} · "${doc.title}"`);
  }

  if (APPLY && incomeCount > 0) {
    const { deletedCount } = await expenses.deleteMany({ type: 'income' });
    console.log(`\nDeleted ${deletedCount} income document(s).`);
  }

  // ── Stale `type` field on the surviving expenses ──────────────────────────
  // Runs after the delete so it only ever touches rows that are staying.
  const staleCount = await expenses.countDocuments({ type: { $exists: true } });
  const remainingStale = APPLY ? staleCount : Math.max(staleCount - incomeCount, 0);

  if (APPLY && remainingStale > 0) {
    const { modifiedCount } = await expenses.updateMany(
      { type: { $exists: true } },
      { $unset: { type: '' } }
    );
    console.log(`Unset \`type\` on ${modifiedCount} remaining expense(s).`);
  }

  console.log(
    `\n${APPLY ? 'Removed' : 'Would remove'}: ${incomeCount} income document(s)` +
      (recurringTemplates > 0 ? ` (${recurringTemplates} recurring template(s))` : '') +
      `, and ${APPLY ? 'cleared' : 'would clear'} \`type\` from ${remainingStale} remaining expense(s).`
  );

  if (!APPLY && incomeCount + remainingStale > 0) {
    console.log('Re-run with --apply to write these changes.');
  }

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
