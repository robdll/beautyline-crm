import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Customer from '@/models/Customer';
import { requireUser } from '@/lib/guards';
import { readJsonBody } from '@/lib/request';

export async function GET(request: Request) {
  const { error, user } = await requireUser();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('q')?.trim();

  await connectDB();
  const query: Record<string, unknown> = { salonId: user.salonId };
  if (search) query.name = { $regex: search, $options: 'i' };

  const customers = await Customer.find(query).sort({ name: 1 }).limit(500).lean();
  return NextResponse.json({ customers });
}

export async function POST(request: Request) {
  const { error, user } = await requireUser();
  if (error) return error;

  const body = await readJsonBody(request);
  if (!body || typeof body.name !== 'string' || !body.name.trim()) {
    return NextResponse.json({ error: 'Il nome è obbligatorio.' }, { status: 400 });
  }

  const allowedGenders = ['F', 'M', 'Altro', ''] as const;
  const gender = allowedGenders.find((g) => g === body.gender) ?? '';

  await connectDB();
  const customer = await Customer.create({
    salonId: user.salonId,
    name: String(body.name).trim(),
    email: typeof body.email === 'string' ? body.email.trim() : '',
    phone: typeof body.phone === 'string' ? body.phone.trim() : '',
    gender,
    birthDate: body.birthDate ? new Date(String(body.birthDate)) : null,
    notes: typeof body.notes === 'string' ? body.notes : '',
  });

  return NextResponse.json({ customer }, { status: 201 });
}
