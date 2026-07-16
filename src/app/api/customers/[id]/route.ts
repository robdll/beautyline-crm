import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Customer from '@/models/Customer';
import { requireUser } from '@/lib/guards';
import { readJsonBody } from '@/lib/request';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;

  const body = await readJsonBody(request);
  if (!body) return NextResponse.json({ error: 'Body non valido.' }, { status: 400 });

  await connectDB();
  const customer = await Customer.findOne({ _id: id, salonId: user.salonId });
  if (!customer) return NextResponse.json({ error: 'Cliente non trovato.' }, { status: 404 });

  if (typeof body.name === 'string' && body.name.trim()) customer.name = body.name.trim();
  if (typeof body.email === 'string') customer.email = body.email.trim();
  if (typeof body.phone === 'string') customer.phone = body.phone.trim();
  if (typeof body.gender === 'string') customer.gender = body.gender as typeof customer.gender;
  if ('birthDate' in body) customer.birthDate = body.birthDate ? new Date(String(body.birthDate)) : null;
  if (typeof body.notes === 'string') customer.notes = body.notes;

  await customer.save();
  return NextResponse.json({ customer });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;

  await connectDB();
  const customer = await Customer.findOne({ _id: id, salonId: user.salonId });
  if (!customer) return NextResponse.json({ error: 'Cliente non trovato.' }, { status: 404 });

  await customer.softDelete();
  return NextResponse.json({ ok: true });
}
