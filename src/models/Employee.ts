import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { softDeletePlugin } from './plugins/softDelete';

export interface IEmployee extends Document {
  salonId: Types.ObjectId;
  name: string;
  /** Numero in formato E.164, usato per l'agenda WhatsApp giornaliera. */
  phone?: string;
  typeId: Types.ObjectId;
  /** Colore della colonna nel calendario. */
  color: string;
  active: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  softDelete: () => Promise<IEmployee>;
  restore: () => Promise<IEmployee>;
}

const EmployeeSchema = new Schema<IEmployee>(
  {
    salonId: { type: Schema.Types.ObjectId, ref: 'Salon', required: true, index: true },
    name: { type: String, required: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    typeId: { type: Schema.Types.ObjectId, ref: 'EmployeeType', required: true },
    color: { type: String, default: '#8B66A9' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

EmployeeSchema.plugin(softDeletePlugin);
EmployeeSchema.index({ salonId: 1, name: 1 });

const Employee: Model<IEmployee> =
  mongoose.models.Employee || mongoose.model<IEmployee>('Employee', EmployeeSchema);

export default Employee;
