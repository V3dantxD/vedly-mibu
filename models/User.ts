import mongoose, { Schema, models } from 'mongoose';

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    password: { type: String, required: true },
    phone: { type: String, default: '' },
    avatar: { type: String, default: '' },
    currency: { type: String, default: 'INR' },
  },
  { timestamps: true }
);



const User = models.User || mongoose.model('User', UserSchema);
export default User;
