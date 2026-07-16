import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { softDeletePlugin } from './plugins/softDelete';

/** Cabine: spazi fisici in cui viene erogato un servizio prenotato. */
export interface ICabin extends Document {
  salonId: Types.ObjectId;
  name: string;
  notes?: string;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  softDelete: () => Promise<ICabin>;
  restore: () => Promise<ICabin>;
}

const CabinSchema = new Schema<ICabin>(
  {
    salonId: { type: Schema.Types.ObjectId, ref: 'Salon', required: true, index: true },
    name: { type: String, required: true, trim: true },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

CabinSchema.plugin(softDeletePlugin);
CabinSchema.index({ salonId: 1, name: 1 });

const Cabin: Model<ICabin> =
  mongoose.models.Cabin || mongoose.model<ICabin>('Cabin', CabinSchema);

export default Cabin;
