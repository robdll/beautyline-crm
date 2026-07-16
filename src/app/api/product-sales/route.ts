import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import ProductSale from '@/models/ProductSale';
import Product from '@/models/Product';
import { requireUser } from '@/lib/guards';
import { readJsonBody } from '@/lib/request';

export async function GET(request: Request) {
  const { error, user } = await requireUser();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const bookingId = searchParams.get('bookingId');

  await connectDB();
  const query: Record<string, unknown> = { salonId: user.salonId };
  if (bookingId) query.bookingId = bookingId;

  const sales = await ProductSale.find(query)
    .populate('customerId', 'name')
    .populate('employeeId', 'name')
    .sort({ soldAt: -1 })
    .limit(500)
    .lean();
  return NextResponse.json({ sales });
}

export async function POST(request: Request) {
  const { error, user } = await requireUser();
  if (error) return error;

  const body = await readJsonBody(request);
  if (!body || !body.productId) {
    return NextResponse.json({ error: 'Prodotto obbligatorio.' }, { status: 400 });
  }

  await connectDB();
  const product = await Product.findById(body.productId).lean();
  if (!product) return NextResponse.json({ error: 'Prodotto non trovato.' }, { status: 404 });

  const quantity = Math.max(1, Number(body.quantity) || 1);
  const variantLabel = typeof body.variantLabel === 'string' ? body.variantLabel : '';
  const variant = product.variants?.find((v) => `${v.value} ${v.unit}` === variantLabel);
  const defaultPrice = variant ? variant.cost : product.cost;
  const unitPrice = body.unitPrice != null && body.unitPrice !== '' ? Number(body.unitPrice) : defaultPrice;

  if (Number.isNaN(unitPrice) || unitPrice < 0) {
    return NextResponse.json({ error: 'Prezzo non valido.' }, { status: 400 });
  }

  const asId = (v: unknown) => (typeof v === 'string' && v ? v : null);

  const sale = await ProductSale.create({
    salonId: user.salonId,
    productId: product._id,
    productName: product.name,
    variantLabel,
    quantity,
    unitPrice,
    customerId: asId(body.customerId),
    employeeId: asId(body.employeeId),
    bookingId: asId(body.bookingId),
    soldAt: body.soldAt ? new Date(String(body.soldAt)) : new Date(),
  });

  return NextResponse.json({ sale }, { status: 201 });
}
