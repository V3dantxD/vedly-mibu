import mongoose, { Schema, models } from 'mongoose';

const SplitParticipantSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    amount: { type: Number, required: true },
    percentage: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    isPaid: { type: Boolean, default: false },
  },
  { _id: false }
);

const SplitExpenseSchema = new Schema(
  {
    groupId: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
    expenseId: { type: Schema.Types.ObjectId, ref: 'Expense', default: null },
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    paidBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    paidByName: { type: String, required: true },
    participants: [SplitParticipantSchema],
    splitType: { 
      type: String, 
      enum: ['equal', 'percentage', 'shares', 'custom'], 
      default: 'equal' 
    },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

SplitExpenseSchema.index({ groupId: 1 });
SplitExpenseSchema.index({ paidBy: 1 });
SplitExpenseSchema.index({ 'participants.userId': 1, date: -1 });

const SplitExpense = models.SplitExpense || mongoose.model('SplitExpense', SplitExpenseSchema);
export default SplitExpense;
