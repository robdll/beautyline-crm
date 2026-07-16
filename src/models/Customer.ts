import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { softDeletePlugin } from './plugins/softDelete';

export interface ICustomer extends Document {
  salonId: Types.ObjectId;
  name: string;
  email?: string;
  /** Numero in formato E.164 (es. +393331234567), usato per i promemoria WhatsApp. */
  phone?: string;
  gender?: 'F' | 'M' | 'Altro' | '';
  birthDate?: Date | null;
  notes?: string;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  softDelete: () => Promise<ICustomer>;
  restore: () => Promise<ICustomer>;
}

const CustomerSchema = new Schema<ICustomer>(
  {
    salonId: { type: Schema.Types.ObjectId, ref: 'Salon', required: true, index: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true, default: '' },
    phone: { type: String, trim: true, default: '' },
    gender: { type: String, enum: ['F', 'M', 'Altro', ''], default: '' },
    birthDate: { type: Date, default: null },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

CustomerSchema.plugin(softDeletePlugin);
CustomerSchema.index({ salonId: 1, name: 1 });

const Customer: Model<ICustomer> =
  mongoose.models.Customer || mongoose.model<ICustomer>('Customer', CustomerSchema);

export default Customer;
