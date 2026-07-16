import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Employee from '@/models/Employee';
import { requireUser } from '@/lib/guards';
import { readJsonBody } from '@/lib/request';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;

  const body = await readJsonBody(request);
  if (!body) return NextResponse.json({ error: 'Body non valido.' }, { status: 400 });

  await connectDB();
  const employee = await Employee.findOne({ _id: id, salonId: user.salonId });
  if (!employee) return NextResponse.json({ error: 'Dipendente non trovata.' }, { status: 404 });

  if (typeof body.name === 'string' && body.name.trim()) employee.name = body.name.trim();
  if (typeof body.phone === 'string') employee.phone = body.phone.trim();
  if (body.typeId) employee.typeId = body.typeId as typeof employee.typeId;
  if (typeof body.color === 'string') employee.color = body.color;
  if (typeof body.active === 'boolean') employee.active = body.active;

  await employee.save();
  return NextResponse.json({ employee });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;

  await connectDB();
  const employee = await Employee.findOne({ _id: id, salonId: user.salonId });
  if (!employee) return NextResponse.json({ error: 'Dipendente non trovata.' }, { status: 404 });

  await employee.softDelete();
  return NextResponse.json({ ok: true });
}
