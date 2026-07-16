import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Employee from '@/models/Employee';
import { requireUser } from '@/lib/guards';
import { readJsonBody } from '@/lib/request';

export async function GET() {
  const { error, user } = await requireUser();
  if (error) return error;

  await connectDB();
  const employees = await Employee.find({ salonId: user.salonId })
    .populate('typeId', 'name')
    .sort({ name: 1 })
    .lean();
  return NextResponse.json({ employees });
}

export async function POST(request: Request) {
  const { error, user } = await requireUser();
  if (error) return error;

  const body = await readJsonBody(request);
  if (!body || typeof body.name !== 'string' || !body.name.trim() || typeof body.typeId !== 'string' || !body.typeId) {
    return NextResponse.json({ error: 'Nome e tipo sono obbligatori.' }, { status: 400 });
  }

  await connectDB();
  const employee = await Employee.create({
    salonId: user.salonId,
    name: String(body.name).trim(),
    phone: typeof body.phone === 'string' ? body.phone.trim() : '',
    typeId: body.typeId,
    color: typeof body.color === 'string' ? body.color : '#8B66A9',
    active: body.active !== false,
  });

  return NextResponse.json({ employee }, { status: 201 });
}
