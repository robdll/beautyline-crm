import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Cabin from '@/models/Cabin';
import { requireUser } from '@/lib/guards';
import { readJsonBody } from '@/lib/request';

export async function GET() {
  const { error, user } = await requireUser();
  if (error) return error;

  await connectDB();
  const cabins = await Cabin.find({ salonId: user.salonId }).sort({ name: 1 }).lean();
  return NextResponse.json({ cabins });
}

export async function POST(request: Request) {
  const { error, user } = await requireUser();
  if (error) return error;

  const body = await readJsonBody(request);
  if (!body || typeof body.name !== 'string' || !body.name.trim()) {
    return NextResponse.json({ error: 'Il nome è obbligatorio.' }, { status: 400 });
  }

  await connectDB();
  const cabin = await Cabin.create({
    salonId: user.salonId,
    name: body.name.trim(),
    notes: typeof body.notes === 'string' ? body.notes : '',
  });

  return NextResponse.json({ cabin }, { status: 201 });
}
