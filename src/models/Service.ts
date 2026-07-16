import mongoose, { Schema, Document, Model } from 'mongoose';
import { softDeletePlugin } from './plugins/softDelete';

/**
 * Stesso schema della collection `services` di beautyline-webapp (DB condiviso),
 * esteso con i campi necessari alla prenotazione (durata, tipo operatore, prezzo promo).
 * I campi extra sono opzionali: la webapp li ignora.
 */
export interface IService extends Document {
  type: string;
  name: string;
  description: string;
  media: string[];
  cost: number;
  priceFrom?: boolean;
  isPromo: boolean;
  promoStartsAt?: Date | null;
  promoEndsAt?: Date | null;
  /** Durata del servizio in minuti (necessaria per prenotare). */
  durationMinutes?: number | null;
  /** Nome del tipo di dipendente richiesto (EmployeeType.name), vuoto = qualsiasi. */
  requiredEmployeeType?: string;
  /** Prezzo promozionale applicato in prenotazione quando valorizzato. */
  promoPrice?: number | null;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  softDelete: () => Promise<IService>;
  restore: () => Promise<IService>;
}

const ServiceSchema = new Schema<IService>(
  {
    type: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    media: [{ type: String }],
    cost: { type: Number, required: true, min: 0 },
    priceFrom: { type: Boolean, default: false },
    isPromo: { type: Boolean, default: false },
    promoStartsAt: { type: Date, default: null },
    promoEndsAt: { type: Date, default: null },
    durationMinutes: { type: Number, default: null, min: 0 },
    requiredEmployeeType: { type: String, default: '', trim: true },
    promoPrice: { type: Number, default: null, min: 0 },
  },
  { timestamps: true }
);

ServiceSchema.plugin(softDeletePlugin);

const Service: Model<IService> =
  mongoose.models.Service || mongoose.model<IService>('Service', ServiceSchema);

export default Service;
