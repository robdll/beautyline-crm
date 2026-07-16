import { connectDB } from '@/lib/mongodb';
import ProductSale from '@/models/ProductSale';
import { getAuthUser } from '@/lib/auth';
import { PeriodFilter } from '@/components/history/PeriodFilter';
import Link from 'next/link';

export const metadata = { title: 'Vendite prodotti' };
export const dynamic = 'force-dynamic';

export default async function VenditePage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const user = await getAuthUser();
  if (!user) return null;

  const { from, to } = await searchParams;

  await connectDB();
  const query: Record<string, unknown> = { salonId: user.salonId };
  if (from || to) {
    query.soldAt = {
      ...(from ? { $gte: new Date(`${from}T00:00:00Z`) } : {}),
      ...(to ? { $lte: new Date(`${to}T23:59:59Z`) } : {}),
    };
  }

  const sales = await ProductSale.find(query)
    .populate('customerId', 'name')
    .populate('employeeId', 'name')
    .sort({ soldAt: -1 })
    .limit(500)
    .lean();

  const total = sales.reduce((sum, s) => sum + s.quantity * s.unitPrice, 0);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="heading-brand text-2xl font-bold">Vendite prodotti</h1>
        <p className="text-sm text-gray-500 mt-1">
          Le vendite si registrano dalla pagina di dettaglio di una prenotazione. Statistiche aggregate nella pagina
          Statistiche.
        </p>
      </div>

      <PeriodFilter from={from} to={to} />

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b border-gray-100">
              <th className="px-4 py-3 font-medium">Data</th>
              <th className="px-4 py-3 font-medium">Prodotto</th>
              <th className="px-4 py-3 font-medium">Variante</th>
              <th className="px-4 py-3 font-medium">Qta</th>
              <th className="px-4 py-3 font-medium">Totale</th>
              <th className="px-4 py-3 font-medium">Cliente</th>
              <th className="px-4 py-3 font-medium">Venduto da</th>
              <th className="px-4 py-3 font-medium">Prenotazione</th>
            </tr>
          </thead>
          <tbody>
            {sales.map((s) => {
              const customer = s.customerId as unknown as { name?: string } | null;
              const employee = s.employeeId as unknown as { name?: string } | null;
              return (
                <tr key={String(s._id)} className="border-b border-gray-50 hover:bg-muted">
                  <td className="px-4 py-3 whitespace-nowrap">
                    {new Date(s.soldAt).toLocaleDateString('it-IT')}
                  </td>
                  <td className="px-4 py-3 font-medium">{s.productName}</td>
                  <td className="px-4 py-3">{s.variantLabel || '—'}</td>
                  <td className="px-4 py-3">{s.quantity}</td>
                  <td className="px-4 py-3">€ {(s.quantity * s.unitPrice).toFixed(2)}</td>
                  <td className="px-4 py-3">{customer?.name ?? '—'}</td>
                  <td className="px-4 py-3">{employee?.name ?? '—'}</td>
                  <td className="px-4 py-3">
                    {s.bookingId ? (
                      <Link href={`/prenotazioni/${String(s.bookingId)}`} className="text-purple hover:underline">
                        Apri
                      </Link>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              );
            })}
            {sales.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-gray-400">
                  Nessuna vendita nel periodo selezionato.
                </td>
              </tr>
            )}
            {sales.length > 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-3 font-semibold text-right">Totale</td>
                <td className="px-4 py-3 font-semibold">€ {total.toFixed(2)}</td>
                <td colSpan={3} />
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
