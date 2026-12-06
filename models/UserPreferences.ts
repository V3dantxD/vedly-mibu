import mongoose, { Schema, models } from 'mongoose';

const UserPreferencesSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    frequentPeople: [{ type: String }],
    frequentMerchants: [{ type: String }],
    frequentReasons: [{ type: String }],
    frequentCards: [{ type: String }],
    defaultPaymentMethod: { type: String, default: 'google_pay' },
    monthlyBudget: { type: Number, default: 0 },
    currency: { type: String, default: 'INR' },
    emailDigest: { type: String, enum: ['none', 'weekly', 'monthly'], default: 'none' },
    // Stamped by the digest cron. Makes the send idempotent: a retried or
    // double-scheduled run will not mail the same period twice.
    lastDigestSentAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Supports the digest cron's "who is due?" scan.
UserPreferencesSchema.index({ emailDigest: 1, lastDigestSentAt: 1 });

const UserPreferences = models.UserPreferences || mongoose.model('UserPreferences', UserPreferencesSchema);
export default UserPreferences;
