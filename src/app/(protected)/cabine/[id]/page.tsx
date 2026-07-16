import { notFound } from 'next/navigation';
import { Types } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Cabin from '@/models/Cabin';
import { getAuthUser } from '@/lib/auth';
import { getBookingHistory } from '@/server/services/bookingService';
import { BookingHistoryTable, toHistoryRows } from '@/components/history/BookingHistoryTable';
import { PeriodFilter } from '@/components/history/PeriodFilter';

export const metadata = { title: 'Storico cabina' };
export const dynamic = 'force-dynamic';

export default async function CabinaStoricoPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const user = await getAuthUser();
  if (!user) return null;

  const { id } = await params;
  const { from, to } = await searchParams;
  if (!Types.ObjectId.isValid(id)) notFound();

  await connectDB();
  const cabin = await Cabin.findOne({ _id: id, salonId: user.salonId }).lean();
  if (!cabin) notFound();

  const bookings = await getBookingHistory(user.salonId, { cabinId: id, from, to });

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="heading-brand text-2xl font-bold">Cabina: {cabin.name}</h1>
        {cabin.notes && <p className="text-sm text-gray-500 mt-1">{cabin.notes}</p>}
      </div>

      <PeriodFilter from={from} to={to} />
      <BookingHistoryTable rows={toHistoryRows(bookings as unknown as Array<Record<string, unknown>>)} show={['customer', 'employee']} />
    </div>
  );
}
