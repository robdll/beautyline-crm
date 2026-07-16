import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/guards';
import { readJsonBody } from '@/lib/request';
import {
  BookingError,
  createBookings,
  getBookingsForDay,
  type CreateBookingInput,
} from '@/server/services/bookingService';
import { isValidDateKey } from '@/lib/dates';

export async function GET(request: Request) {
  const { error, user } = await requireUser();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date') ?? '';
  if (!isValidDateKey(date)) {
    return NextResponse.json({ error: 'Parametro date (YYYY-MM-DD) obbligatorio.' }, { status: 400 });
  }

  const bookings = await getBookingsForDay(user.salonId, date);
  return NextResponse.json({ bookings });
}

export async function POST(request: Request) {
  const { error, user } = await requireUser();
  if (error) return error;

  const body = await readJsonBody<CreateBookingInput>(request);
  if (!body) return NextResponse.json({ error: 'Body non valido.' }, { status: 400 });

  try {
    const bookings = await createBookings(user.salonId, body);
    return NextResponse.json({ bookings }, { status: 201 });
  } catch (err) {
    if (err instanceof BookingError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    throw err;
  }
}
