import { NextResponse } from 'next/server';
import { requireApiKey } from '@/lib/guards';
import { connectDB } from '@/lib/mongodb';
import Salon from '@/models/Salon';
import { getBookingsForDay } from '@/server/services/bookingService';
import { isValidDateKey, minutesToTime, todayKey } from '@/lib/dates';

/**
 * API read-only server-to-server (es. vista prenotazioni dentro beautyline-webapp).
 * Auth: header `x-api-key` = GESTIONALE_API_KEY.
 */
export async function GET(request: Request) {
  const authError = requireApiKey(request);
  if (authError) return authError;

  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date') ?? todayKey();
  if (!isValidDateKey(date)) {
    return NextResponse.json({ error: 'Parametro date non valido (YYYY-MM-DD).' }, { status: 400 });
  }

  await connectDB();
  // Single-tenant per ora: si usa il primo salone.
  const salon = await Salon.findOne({}).lean();
  if (!salon) return NextResponse.json({ date, bookings: [] });

  const bookings = await getBookingsForDay(String(salon._id), date);

  return NextResponse.json({
    date,
    bookings: bookings.map((b) => {
      const customer = b.customerId as unknown as { name?: string } | null;
      const employee = b.employeeId as unknown as { name?: string; color?: string } | null;
      const cabin = b.cabinId as unknown as { name?: string } | null;
      return {
        id: String(b._id),
        date: b.date,
        startTime: minutesToTime(b.startMinutes),
        endTime: minutesToTime(b.endMinutes),
        service: b.serviceName,
        customer: customer?.name ?? '',
        employee: employee?.name ?? '',
        employeeColor: employee?.color ?? '',
        cabin: cabin?.name ?? '',
        status: b.status,
        price: b.price,
      };
    }),
  });
}
