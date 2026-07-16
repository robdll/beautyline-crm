import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import ProductSale from '@/models/ProductSale';
import { requireUser } from '@/lib/guards';

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;

  await connectDB();
  const sale = await ProductSale.findOne({ _id: id, salonId: user.salonId });
  if (!sale) return NextResponse.json({ error: 'Vendita non trovata.' }, { status: 404 });

  await sale.softDelete();
  return NextResponse.json({ ok: true });
}
