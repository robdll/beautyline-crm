import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Product from '@/models/Product';
import { requireUser } from '@/lib/guards';

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;

  await connectDB();
  const products = await Product.find({})
    .select('brand type name cost variants')
    .sort({ brand: 1, name: 1 })
    .lean();
  return NextResponse.json({ products });
}
