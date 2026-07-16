import { notFound } from 'next/navigation';
import { Types } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Customer from '@/models/Customer';
import { getAuthUser } from '@/lib/auth';
import { getBookingHistory } from '@/server/services/bookingService';
import { getCustomerStats } from '@/server/services/statsService';
import { BookingHistoryTable, toHistoryRows } from '@/components/history/BookingHistoryTable';
import { PeriodFilter } from '@/components/history/PeriodFilter';

export const metadata = { title: 'Storico cliente' };
export const dynamic = 'force-dynamic';

export default async function ClienteStoricoPage({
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
  const customer = await Customer.findOne({ _id: id, salonId: user.salonId }).lean();
  if (!customer) notFound();

  const [bookings, allStats] = await Promise.all([
    getBookingHistory(user.salonId, { customerId: id, from, to }),
    getCustomerStats(user.salonId, {}),
  ]);
  const stats = allStats.find((s) => s.customerId === id);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="heading-brand text-2xl font-bold">{customer.name}</h1>
        <p className="text-sm text-gray-500 mt-1">
          {[customer.phone, customer.email].filter(Boolean).join(' · ') || 'Nessun contatto'}
        </p>
        {customer.notes && <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">{customer.notes}</p>}
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Prenotazioni" value={String(stats.bookingsCount)} />
          <StatCard label="Costo medio / prenotazione" value={`€ ${stats.avgPricePerBooking.toFixed(2)}`} />
          <StatCard
            label="Tempo medio tra visite"
            value={stats.avgDaysBetweenVisits != null ? `${stats.avgDaysBetweenVisits.toFixed(1)} gg` : '—'}
          />
          <StatCard label="Totale speso" value={`€ ${stats.totalSpent.toFixed(2)}`} />
        </div>
      )}

      <PeriodFilter from={from} to={to} />
      <BookingHistoryTable rows={toHistoryRows(bookings as unknown as Array<Record<string, unknown>>)} show={['employee', 'cabin']} />
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
      <p className="text-xs text-gray-500 uppercase tracking-wide">{label}</p>
      <p className="text-xl font-bold mt-1">{value}</p>
    </div>
  );
}
