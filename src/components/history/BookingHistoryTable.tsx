import Link from 'next/link';
import { BOOKING_STATUS_LABELS, type BookingStatus } from '@/models/Booking';
import { formatDateKey, minutesToTime } from '@/lib/dates';

export interface HistoryRow {
  id: string;
  date: string;
  startMinutes: number;
  endMinutes: number;
  serviceName: string;
  price: number;
  status: string;
  customerName?: string;
  employeeName?: string;
  cabinName?: string;
}

interface BookingHistoryTableProps {
  rows: HistoryRow[];
  /** Colonne extra da mostrare (la pagina del cliente non mostra il cliente, ecc.). */
  show: Array<'customer' | 'employee' | 'cabin'>;
}

export function BookingHistoryTable({ rows, show }: BookingHistoryTableProps) {
  const total = rows
    .filter((r) => r.status === 'scheduled' || r.status === 'completed')
    .reduce((sum, r) => sum + r.price, 0);

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-gray-500 border-b border-gray-100">
            <th className="px-4 py-3 font-medium">Data</th>
            <th className="px-4 py-3 font-medium">Ora</th>
            <th className="px-4 py-3 font-medium">Trattamento</th>
            {show.includes('customer') && <th className="px-4 py-3 font-medium">Cliente</th>}
            {show.includes('employee') && <th className="px-4 py-3 font-medium">Operatrice</th>}
            {show.includes('cabin') && <th className="px-4 py-3 font-medium">Cabina</th>}
            <th className="px-4 py-3 font-medium">Prezzo</th>
            <th className="px-4 py-3 font-medium">Stato</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-gray-50 hover:bg-muted">
              <td className="px-4 py-3 capitalize whitespace-nowrap">{formatDateKey(r.date)}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                {minutesToTime(r.startMinutes)}–{minutesToTime(r.endMinutes)}
              </td>
              <td className="px-4 py-3">
                <Link href={`/prenotazioni/${r.id}`} className="text-purple hover:underline">
                  {r.serviceName}
                </Link>
              </td>
              {show.includes('customer') && <td className="px-4 py-3">{r.customerName ?? '—'}</td>}
              {show.includes('employee') && <td className="px-4 py-3">{r.employeeName ?? '—'}</td>}
              {show.includes('cabin') && <td className="px-4 py-3">{r.cabinName ?? '—'}</td>}
              <td className="px-4 py-3">€ {r.price.toFixed(2)}</td>
              <td className="px-4 py-3">{BOOKING_STATUS_LABELS[r.status as BookingStatus] ?? r.status}</td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                Nessuna prenotazione nel periodo selezionato.
              </td>
            </tr>
          )}
          {rows.length > 0 && (
            <tr>
              <td colSpan={3 + show.length} className="px-4 py-3 font-semibold text-right">
                Totale (escluse cancellate)
              </td>
              <td className="px-4 py-3 font-semibold">€ {total.toFixed(2)}</td>
              <td />
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

/** Converte i risultati popolate di getBookingHistory in righe della tabella. */
export function toHistoryRows(bookings: Array<Record<string, unknown>>): HistoryRow[] {
  return bookings.map((b) => {
    const customer = b.customerId as { name?: string } | null;
    const employee = b.employeeId as { name?: string } | null;
    const cabin = b.cabinId as { name?: string } | null;
    return {
      id: String(b._id),
      date: String(b.date),
      startMinutes: Number(b.startMinutes),
      endMinutes: Number(b.endMinutes),
      serviceName: String(b.serviceName),
      price: Number(b.price),
      status: String(b.status),
      customerName: customer?.name,
      employeeName: employee?.name,
      cabinName: cabin?.name,
    };
  });
}
