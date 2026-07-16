import mongoose, { Schema, Document, Model, Types } from 'mongoose';
import { softDeletePlugin } from './plugins/softDelete';

/** Vendita di un prodotto, tipicamente come extra durante un servizio. */
export interface IProductSale extends Document {
  salonId: Types.ObjectId;
  productId: Types.ObjectId;
  /** Snapshot per storico robusto. */
  productName: string;
  /** Etichetta variante (es. "50 ml"), vuota se prodotto base. */
  variantLabel: string;
  quantity: number;
  /** Prezzo unitario applicato (snapshot). */
  unitPrice: number;
  customerId?: Types.ObjectId | null;
  /** Chi ha effettuato la vendita. */
  employeeId?: Types.ObjectId | null;
  /** Prenotazione durante cui e' avvenuta la vendita (opzionale). */
  bookingId?: Types.ObjectId | null;
  soldAt: Date;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  softDelete: () => Promise<IProductSale>;
  restore: () => Promise<IProductSale>;
}

const ProductSaleSchema = new Schema<IProductSale>(
  {
    salonId: { type: Schema.Types.ObjectId, ref: 'Salon', required: true, index: true },
    productId: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    productName: { type: String, required: true },
    variantLabel: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', default: null },
    employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', default: null },
    bookingId: { type: Schema.Types.ObjectId, ref: 'Booking', default: null },
    soldAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true }
);

ProductSaleSchema.plugin(softDeletePlugin);
ProductSaleSchema.index({ salonId: 1, productId: 1, soldAt: 1 });
ProductSaleSchema.index({ salonId: 1, employeeId: 1, soldAt: 1 });
ProductSaleSchema.index({ salonId: 1, bookingId: 1 });

const ProductSale: Model<IProductSale> =
  mongoose.models.ProductSale || mongoose.model<IProductSale>('ProductSale', ProductSaleSchema);

export default ProductSale;
