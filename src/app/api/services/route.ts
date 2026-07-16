import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Service from '@/models/Service';
import { requireUser } from '@/lib/guards';

export async function GET() {
  const { error } = await requireUser();
  if (error) return error;

  await connectDB();
  const services = await Service.find({}).sort({ type: 1, name: 1 }).lean();
  return NextResponse.json({ services });
}
