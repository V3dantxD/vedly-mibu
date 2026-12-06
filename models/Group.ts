import mongoose, { Schema, models } from 'mongoose';

const GroupMemberSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    avatar: { type: String, default: '' },
    role: { type: String, enum: ['admin', 'member'], default: 'member' },
  },
  { _id: false }
);

const GroupProposalSchema = new Schema(
  {
    type: { type: String, enum: ['add', 'remove', 'close', 'reopen', 'edit_expense'], required: true },
    email: { type: String, required: false },
    phone: { type: String, default: '' },
    name: { type: String, default: '' },
    // For edit_expense proposals
    expenseId: { type: Schema.Types.ObjectId, ref: 'SplitExpense', default: null },
    expenseTitle: { type: String, default: '' },
    currentAmount: { type: Number, default: null },
    newAmount: { type: Number, default: null },
    requestedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    approvals: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    rejections: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  },
  { timestamps: true }
);

const GroupSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    image: { type: String, default: '' },
    members: [GroupMemberSchema],
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    pendingProposals: [GroupProposalSchema],
    status: { type: String, enum: ['active', 'closed'], default: 'active' },
  },
  { timestamps: true }
);

GroupSchema.index({ 'members.userId': 1 });
GroupSchema.index({ createdBy: 1 });

const Group = models.Group || mongoose.model('Group', GroupSchema);
export default Group;
