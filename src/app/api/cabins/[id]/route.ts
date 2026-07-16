import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Cabin from '@/models/Cabin';
import { requireUser } from '@/lib/guards';
import { readJsonBody } from '@/lib/request';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;

  const body = await readJsonBody(request);
  if (!body) return NextResponse.json({ error: 'Body non valido.' }, { status: 400 });

  await connectDB();
  const cabin = await Cabin.findOne({ _id: id, salonId: user.salonId });
  if (!cabin) return NextResponse.json({ error: 'Cabina non trovata.' }, { status: 404 });

  if (typeof body.name === 'string' && body.name.trim()) cabin.name = body.name.trim();
  if (typeof body.notes === 'string') cabin.notes = body.notes;

  await cabin.save();
  return NextResponse.json({ cabin });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;

  await connectDB();
  const cabin = await Cabin.findOne({ _id: id, salonId: user.salonId });
  if (!cabin) return NextResponse.json({ error: 'Cabina non trovata.' }, { status: 404 });

  await cabin.softDelete();
  return NextResponse.json({ ok: true });
}
