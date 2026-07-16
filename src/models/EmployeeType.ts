import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { softDeletePlugin } from './plugins/softDelete';

/** Tipologie di dipendente (Operatrice, Onicotecnica, ...), estendibili dal cliente. */
export interface IEmployeeType extends Document {
  salonId: Types.ObjectId;
  name: string;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  softDelete: () => Promise<IEmployeeType>;
  restore: () => Promise<IEmployeeType>;
}

const EmployeeTypeSchema = new Schema<IEmployeeType>(
  {
    salonId: { type: Schema.Types.ObjectId, ref: 'Salon', required: true, index: true },
    name: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

EmployeeTypeSchema.plugin(softDeletePlugin);
EmployeeTypeSchema.index({ salonId: 1, name: 1 }, { unique: true, partialFilterExpression: { deletedAt: null } });

const EmployeeType: Model<IEmployeeType> =
  mongoose.models.EmployeeType || mongoose.model<IEmployeeType>('EmployeeType', EmployeeTypeSchema);

export default EmployeeType;
