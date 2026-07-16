import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ISalon extends Document {
  name: string;
  /** Orario di apertura del calendario, minuti dalla mezzanotte. */
  openingMinutes: number;
  /** Orario di chiusura del calendario, minuti dalla mezzanotte. */
  closingMinutes: number;
  createdAt: Date;
  updatedAt: Date;
}

const SalonSchema = new Schema<ISalon>(
  {
    name: { type: String, required: true, trim: true },
    openingMinutes: { type: Number, default: 8 * 60 },
    closingMinutes: { type: Number, default: 20 * 60 },
  },
  { timestamps: true }
);

const Salon: Model<ISalon> =
  mongoose.models.Salon || mongoose.model<ISalon>('Salon', SalonSchema);

export default Salon;
