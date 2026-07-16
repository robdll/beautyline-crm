import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/guards';
import { readJsonBody } from '@/lib/request';
import { BookingError, updateBooking, type UpdateBookingInput } from '@/server/services/bookingService';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error, user } = await requireUser();
  if (error) return error;
  const { id } = await params;

  const body = await readJsonBody<UpdateBookingInput>(request);
  if (!body) return NextResponse.json({ error: 'Body non valido.' }, { status: 400 });

  try {
    const booking = await updateBooking(user.salonId, id, body);
    return NextResponse.json({ booking });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
