import Link from 'next/link';
import { connectDB } from '@/lib/mongodb';
import Employee from '@/models/Employee';
import Salon from '@/models/Salon';
import { getAuthUser } from '@/lib/auth';
import { getBookingsForDay } from '@/server/services/bookingService';
import { addDaysToKey, formatDateKey, isValidDateKey, todayKey } from '@/lib/dates';
import DayCalendar, { type CalendarBooking, type CalendarEmployee } from '@/components/calendar/DayCalendar';

export const metadata = { title: 'Calendario' };
export const dynamic = 'force-dynamic';

export default async function CalendarioPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const user = await getAuthUser();
  if (!user) return null;

  const params = await searchParams;
  const date = params.date && isValidDateKey(params.date) ? params.date : todayKey();

  await connectDB();
  const [employees, bookings, salon] = await Promise.all([
    Employee.find({ salonId: user.salonId, active: true }).sort({ name: 1 }).lean(),
    getBookingsForDay(user.salonId, date),
    Salon.findById(user.salonId).lean(),
  ]);

  const calendarEmployees: CalendarEmployee[] = employees.map((e) => ({
    id: String(e._id),
    name: e.name,
    color: e.color,
  }));

  const calendarBookings: CalendarBooking[] = bookings.map((b) => {
    const customer = b.customerId as unknown as { name?: string } | null;
    const employee = b.employeeId as unknown as { _id: unknown } | null;
    const cabin = b.cabinId as unknown as { name?: string } | null;
    return {
      id: String(b._id),
      employeeId: employee ? String(employee._id) : '',
      startMinutes: b.startMinutes,
      endMinutes: b.endMinutes,
      customerName: customer?.name ?? '?',
      serviceName: b.serviceName,
      cabinName: cabin?.name ?? '',
      status: b.status,
    };
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="heading-brand text-2xl font-bold">Calendario</h1>
        <Link
          href={`/prenotazioni/nuova?date=${date}`}
          className="inline-flex items-center justify-center font-medium bg-primary text-white hover:bg-primary/90 rounded-[40px] px-4 py-2 text-sm transition-colors"
        >
          Nuova prenotazione
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <Link href={`/calendario?date=${addDaysToKey(date, -1)}`} className="text-purple hover:underline text-sm">
          ← Giorno prima
        </Link>
        <span className="font-semibold capitalize">{formatDateKey(date, { weekday: 'long', month: 'long' })}</span>
        <Link href={`/calendario?date=${addDaysToKey(date, 1)}`} className="text-purple hover:underline text-sm">
          Giorno dopo →
        </Link>
        {date !== todayKey() && (
          <Link href="/calendario" className="text-primary hover:underline text-sm">
            Oggi
          </Link>
        )}
      </div>

      {calendarEmployees.length === 0 ? (
        <p className="text-gray-400">
          Nessuna dipendente attiva: aggiungile dalla pagina <Link href="/dipendenti" className="text-purple underline">Dipendenti</Link>.
        </p>
      ) : (
        <DayCalendar
          date={date}
          employees={calendarEmployees}
          bookings={calendarBookings}
          openingMinutes={salon?.openingMinutes ?? 8 * 60}
          closingMinutes={salon?.closingMinutes ?? 20 * 60}
        />
      )}
    </div>
  );
}
