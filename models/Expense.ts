import mongoose, { Schema, models } from 'mongoose';

const ExpenseSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    groupId: { type: Schema.Types.ObjectId, ref: 'Group', default: null },
    amount: { type: Number, required: true, min: 0 },
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true },
    paidTo: { type: String, trim: true, default: '' },
    reason: { type: String, trim: true, default: '' },
    merchant: { type: String, trim: true, default: '' },
    paymentMethod: { type: String, required: true },
    card: { type: String, default: '' },
    date: { type: Date, default: Date.now },
    notes: { type: String, trim: true, default: '' },
    isRecurring: { type: Boolean, default: false },
    recurringFrequency: { 
      type: String, 
      enum: ['daily', 'weekly', 'monthly', 'yearly'],
      default: null 
    },
    isPaused: { type: Boolean, default: false },
    nextDueDate: { type: Date, default: null },
    recurringParentId: { type: Schema.Types.ObjectId, ref: 'Expense', default: null },
  },
  { timestamps: true }
);

ExpenseSchema.index({ userId: 1, date: -1 });
ExpenseSchema.index({ userId: 1, category: 1 });
ExpenseSchema.index({ groupId: 1 });
ExpenseSchema.index({ isRecurring: 1, isPaused: 1, nextDueDate: 1 });

const Expense = models.Expense || mongoose.model('Expense', ExpenseSchema);
export default Expense;
