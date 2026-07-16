import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { softDeletePlugin } from './plugins/softDelete';

export const BOOKING_STATUSES = ['scheduled', 'completed', 'cancelled', 'no-show'] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  scheduled: 'Prenotata',
  completed: 'Completata',
  cancelled: 'Cancellata',
  'no-show': 'Non presentata',
};

/**
 * Una prenotazione = un servizio erogato da UNA operatrice in UNA cabina.
 * Un appuntamento che richiede piu' operatrici genera piu' Booking legate da `groupId`,
 * cosi' le statistiche "2 operatrici = 2 prenotazioni" sono native.
 * Orari salvati come data a muro (dateKey) + minuti, fuso del salone (vedi lib/dates.ts).
 */
export interface IBooking extends Document {
  salonId: Types.ObjectId;
  customerId: Types.ObjectId;
  serviceId: Types.ObjectId;
  employeeId: Types.ObjectId;
  cabinId: Types.ObjectId;
  /** YYYY-MM-DD nel fuso del salone. */
  date: string;
  /** Minuti dalla mezzanotte. */
  startMinutes: number;
  endMinutes: number;
  /** Snapshot del prezzo applicato (considera eventuale promo, modificabile nel form). */
  price: number;
  /** Snapshot del nome servizio, per storico robusto anche se il servizio cambia. */
  serviceName: string;
  status: BookingStatus;
  notes: string;
  /** Lega prenotazioni simultanee dello stesso appuntamento multi-operatrice. */
  groupId?: string;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  softDelete: () => Promise<IBooking>;
  restore: () => Promise<IBooking>;
}

const BookingSchema = new Schema<IBooking>(
  {
    salonId: { type: Schema.Types.ObjectId, ref: 'Salon', required: true, index: true },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    serviceId: { type: Schema.Types.ObjectId, ref: 'Service', required: true },
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
    cabinId: { type: Schema.Types.ObjectId, ref: 'Cabin', required: true },
    date: { type: String, required: true },
    startMinutes: { type: Number, required: true, min: 0, max: 24 * 60 },
    endMinutes: { type: Number, required: true, min: 0, max: 24 * 60 },
    price: { type: Number, required: true, min: 0 },
    serviceName: { type: String, required: true },
    status: { type: String, enum: BOOKING_STATUSES, default: 'scheduled' },
    notes: { type: String, default: '' },
    groupId: { type: String, default: null },
  },
  { timestamps: true }
);

BookingSchema.plugin(softDeletePlugin);
BookingSchema.index({ salonId: 1, date: 1 });
BookingSchema.index({ salonId: 1, customerId: 1, date: 1 });
BookingSchema.index({ salonId: 1, employeeId: 1, date: 1 });
BookingSchema.index({ salonId: 1, cabinId: 1, date: 1 });

const Booking: Model<IBooking> =
  mongoose.models.Booking || mongoose.model<IBooking>('Booking', BookingSchema);

export default Booking;
