import mongoose, { Schema, Document, Model, Types } from 'mongoose';

/** Log dei messaggi WhatsApp inviati, con chiave di idempotenza anti-doppio-invio. */
export interface IMessageLog extends Document {
  salonId: Types.ObjectId;
  /** es. "customer-reminder" | "employee-agenda" */
  type: string;
  recipientPhone: string;
  recipientName: string;
  /** Chiave univoca es. "customer-reminder:+39333...:2026-07-17". */
  idempotencyKey: string;
  status: 'sent' | 'failed';
  errorMessage?: string;
  sentAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const MessageLogSchema = new Schema<IMessageLog>(
  {
    salonId: { type: Schema.Types.ObjectId, ref: 'Salon', required: true, index: true },
    type: { type: String, required: true },
    recipientPhone: { type: String, required: true },
    recipientName: { type: String, default: '' },
    idempotencyKey: { type: String, required: true, unique: true },
    status: { type: String, enum: ['sent', 'failed'], required: true },
    errorMessage: { type: String, default: '' },
    sentAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true }
);

MessageLogSchema.index({ salonId: 1, type: 1, sentAt: -1 });

const MessageLog: Model<IMessageLog> =
  mongoose.models.MessageLog || mongoose.model<IMessageLog>('MessageLog', MessageLogSchema);

export default MessageLog;
