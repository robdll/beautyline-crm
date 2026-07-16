import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { softDeletePlugin } from './plugins/softDelete';

/**
 * Utenti del gestionale (titolare/staff del centro).
 * Collection separata da `users` della webapp, che resta per i clienti e-commerce.
 */
export interface IStaffUser extends Document {
  salonId: Types.ObjectId;
  email: string;
  passwordHash: string;
  name: string;
  role: 'owner' | 'staff';
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  softDelete: () => Promise<IStaffUser>;
  restore: () => Promise<IStaffUser>;
}

const StaffUserSchema = new Schema<IStaffUser>(
  {
    salonId: { type: Schema.Types.ObjectId, ref: 'Salon', required: true, index: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ['owner', 'staff'], default: 'staff' },
  },
  { timestamps: true }
);

StaffUserSchema.plugin(softDeletePlugin);

const StaffUser: Model<IStaffUser> =
  mongoose.models.StaffUser || mongoose.model<IStaffUser>('StaffUser', StaffUserSchema);

export default StaffUser;
