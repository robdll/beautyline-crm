import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import EmployeeType from '@/models/EmployeeType';
import { requireUser } from '@/lib/guards';
import { readJsonBody } from '@/lib/request';

export async function GET() {
  const { error, user } = await requireUser();
  if (error) return error;

  await connectDB();
  const types = await EmployeeType.find({ salonId: user.salonId }).sort({ name: 1 }).lean();
  return NextResponse.json({ types });
}

export async function POST(request: Request) {
  const { error, user } = await requireUser();
  if (error) return error;

  const body = await readJsonBody(request);
  if (!body || typeof body.name !== 'string' || !body.name.trim()) {
    return NextResponse.json({ error: 'Il nome è obbligatorio.' }, { status: 400 });
  }

  await connectDB();
  try {
    const type = await EmployeeType.create({ salonId: user.salonId, name: body.name.trim() });
    return NextResponse.json({ type }, { status: 201 });
  } catch (err: unknown) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 11000) {
      return NextResponse.json({ error: 'Esiste già un tipo con questo nome.' }, { status: 409 });
    }
    throw err;
  }
}
