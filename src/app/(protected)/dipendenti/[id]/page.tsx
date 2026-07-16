import { notFound } from 'next/navigation';
import { Types } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Employee from '@/models/Employee';
import { getAuthUser } from '@/lib/auth';
import { getBookingHistory } from '@/server/services/bookingService';
import { getEmployeeStats } from '@/server/services/statsService';
import { BookingHistoryTable, toHistoryRows } from '@/components/history/BookingHistoryTable';
import { PeriodFilter } from '@/components/history/PeriodFilter';

export const metadata = { title: 'Storico dipendente' };
export const dynamic = 'force-dynamic';

export default async function DipendenteStoricoPage({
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
  const employee = await Employee.findOne({ _id: id, salonId: user.salonId }).lean();
  if (!employee) notFound();

  const [bookings, allStats] = await Promise.all([
    getBookingHistory(user.salonId, { employeeId: id, from, to }),
    getEmployeeStats(user.salonId, { from, to }),
  ]);
  const stats = allStats.find((s) => s.employeeId === id);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <span className="w-4 h-4 rounded-full" style={{ backgroundColor: employee.color }} />
        <h1 className="heading-brand text-2xl font-bold">{employee.name}</h1>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Servizi erogati (periodo)" value={String(stats.servicesCount)} />
          <StatCard label="Valore totale servizi" value={`€ ${stats.servicesTotal.toFixed(2)}`} />
          <StatCard label="Valore medio servizio" value={`€ ${stats.servicesAvg.toFixed(2)}`} />
          <StatCard label="Prodotti venduti (valore)" value={`€ ${stats.productSalesTotal.toFixed(2)}`} />
        </div>
      )}

      <PeriodFilter from={from} to={to} />
      <BookingHistoryTable rows={toHistoryRows(bookings as unknown as Array<Record<string, unknown>>)} show={['customer', 'cabin']} />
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
