import mongoose, { Schema, models } from 'mongoose';

const SettlementSchema = new Schema(
  {
    fromUser: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    fromUserName: { type: String, required: true },
    toUser: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    toUserName: { type: String, required: true },
    groupId: { type: Schema.Types.ObjectId, ref: 'Group', required: true },
    amount: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, required: true },
    status: { 
      type: String, 
      enum: ['pending', 'completed', 'cancelled'], 
      default: 'pending' 
    },
    date: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

SettlementSchema.index({ groupId: 1 });
SettlementSchema.index({ fromUser: 1 });
SettlementSchema.index({ toUser: 1 });

const Settlement = models.Settlement || mongoose.model('Settlement', SettlementSchema);
export default Settlement;
