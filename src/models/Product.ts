import mongoose, { Schema, Document, Model } from 'mongoose';
import { softDeletePlugin } from './plugins/softDelete';

/** Stesso schema della collection `products` di beautyline-webapp (DB condiviso). */
export interface IProductVariant {
  cost: number;
  unit: string;
  value: number;
}

export interface IProduct extends Document {
  brand: string;
  type: string;
  name: string;
  description: string;
  media: string[];
  cost: number;
  variants: IProductVariant[];
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
  softDelete: () => Promise<IProduct>;
  restore: () => Promise<IProduct>;
}

const ProductVariantSchema = new Schema<IProductVariant>(
  {
    cost: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true, trim: true },
    value: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const ProductSchema = new Schema<IProduct>(
  {
    brand: { type: String, required: true, trim: true },
    type: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    media: [{ type: String }],
    cost: { type: Number, required: true, min: 0 },
    variants: { type: [ProductVariantSchema], default: [] },
  },
  { timestamps: true }
);

ProductSchema.plugin(softDeletePlugin);

const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>('Product', ProductSchema);

export default Product;
