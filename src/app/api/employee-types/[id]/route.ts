import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import EmployeeType from '@/models/EmployeeType';
import Employee from '@/models/Employee';
import { requireUser } from '@/lib/guards';
import { readJsonBody } from '@/lib/request';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;

  const body = await readJsonBody(request);
  if (!body || typeof body.name !== 'string' || !body.name.trim()) {
    return NextResponse.json({ error: 'Il nome è obbligatorio.' }, { status: 400 });
  }

  await connectDB();
  const type = await EmployeeType.findOne({ _id: id, salonId: user.salonId });
  if (!type) return NextResponse.json({ error: 'Tipo non trovato.' }, { status: 404 });

  type.name = body.name.trim();
  await type.save();
  return NextResponse.json({ type });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;

  await connectDB();
  const inUse = await Employee.countDocuments({ salonId: user.salonId, typeId: id });
  if (inUse > 0) {
    return NextResponse.json(
      { error: 'Impossibile eliminare: esistono dipendenti con questo tipo.' },
      { status: 409 }
    );
  }

  const type = await EmployeeType.findOne({ _id: id, salonId: user.salonId });
  if (!type) return NextResponse.json({ error: 'Tipo non trovato.' }, { status: 404 });

  await type.softDelete();
  return NextResponse.json({ ok: true });
}
