import Link from 'next/link';
import { getAuthUser } from '@/lib/auth';
import { getCustomerStats, getEmployeeStats, getProductStats } from '@/server/services/statsService';
import { PeriodFilter } from '@/components/history/PeriodFilter';

export const metadata = { title: 'Statistiche' };
export const dynamic = 'force-dynamic';

export default async function StatistichePage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const user = await getAuthUser();
  if (!user) return null;

  const { from, to } = await searchParams;
  const period = { from, to };

  const [productStats, customerStats, employeeStats] = await Promise.all([
    getProductStats(user.salonId, period),
    getCustomerStats(user.salonId, period),
    getEmployeeStats(user.salonId, period),
  ]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="heading-brand text-2xl font-bold">Statistiche</h1>
        <PeriodFilter from={from} to={to} />
      </div>

      <section>
        <h2 className="heading-brand font-bold mb-3">Dipendenti</h2>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="px-4 py-3 font-medium">Dipendente</th>
                <th className="px-4 py-3 font-medium">Servizi erogati</th>
                <th className="px-4 py-3 font-medium">Valore totale</th>
                <th className="px-4 py-3 font-medium">Valore medio</th>
                <th className="px-4 py-3 font-medium">Prodotti venduti (pz)</th>
                <th className="px-4 py-3 font-medium">Prodotti venduti (€)</th>
                <th className="px-4 py-3 font-medium">Vendita media / servizio</th>
              </tr>
            </thead>
            <tbody>
              {employeeStats.map((s) => (
                <tr key={s.employeeId} className="border-b border-gray-50 hover:bg-muted">
                  <td className="px-4 py-3">
                    <Link href={`/dipendenti/${s.employeeId}`} className="font-medium text-purple hover:underline">
                      {s.employeeName}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{s.servicesCount}</td>
                  <td className="px-4 py-3">€ {s.servicesTotal.toFixed(2)}</td>
                  <td className="px-4 py-3">€ {s.servicesAvg.toFixed(2)}</td>
                  <td className="px-4 py-3">{s.productSalesCount}</td>
                  <td className="px-4 py-3">€ {s.productSalesTotal.toFixed(2)}</td>
                  <td className="px-4 py-3">€ {s.avgProductSalePerService.toFixed(2)}</td>
                </tr>
              ))}
              {employeeStats.length === 0 && (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-gray-400">Nessun dato.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="heading-brand font-bold mb-3">Clienti</h2>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="px-4 py-3 font-medium">Cliente</th>
                <th className="px-4 py-3 font-medium">Appuntamenti prenotati</th>
                <th className="px-4 py-3 font-medium">Costo medio / prenotazione</th>
                <th className="px-4 py-3 font-medium">Tempo medio tra visite</th>
                <th className="px-4 py-3 font-medium">Totale speso</th>
                <th className="px-4 py-3 font-medium">Ultima visita</th>
              </tr>
            </thead>
            <tbody>
              {customerStats.map((s) => (
                <tr key={s.customerId} className="border-b border-gray-50 hover:bg-muted">
                  <td className="px-4 py-3">
                    <Link href={`/clienti/${s.customerId}`} className="font-medium text-purple hover:underline">
                      {s.customerName}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{s.bookingsCount}</td>
                  <td className="px-4 py-3">€ {s.avgPricePerBooking.toFixed(2)}</td>
                  <td className="px-4 py-3">
                    {s.avgDaysBetweenVisits != null ? `${s.avgDaysBetweenVisits.toFixed(1)} gg` : '—'}
                  </td>
                  <td className="px-4 py-3">€ {s.totalSpent.toFixed(2)}</td>
                  <td className="px-4 py-3">{s.lastVisit ?? '—'}</td>
                </tr>
              ))}
              {customerStats.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Nessun dato.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h2 className="heading-brand font-bold mb-3">Prodotti</h2>
        <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="px-4 py-3 font-medium">Prodotto</th>
                <th className="px-4 py-3 font-medium">Pezzi venduti</th>
                <th className="px-4 py-3 font-medium">Ricavo</th>
                <th className="px-4 py-3 font-medium">N. vendite</th>
                <th className="px-4 py-3 font-medium">Tempo medio tra vendite</th>
                <th className="px-4 py-3 font-medium">Ultima vendita</th>
              </tr>
            </thead>
            <tbody>
              {productStats.map((s) => (
                <tr key={s.productId} className="border-b border-gray-50 hover:bg-muted">
                  <td className="px-4 py-3 font-medium">{s.productName}</td>
                  <td className="px-4 py-3">{s.totalQuantity}</td>
                  <td className="px-4 py-3">€ {s.totalRevenue.toFixed(2)}</td>
                  <td className="px-4 py-3">{s.salesCount}</td>
                  <td className="px-4 py-3">
                    {s.avgDaysBetweenSales != null ? `${s.avgDaysBetweenSales.toFixed(1)} gg` : '—'}
                  </td>
                  <td className="px-4 py-3">
                    {s.lastSoldAt ? new Date(s.lastSoldAt).toLocaleDateString('it-IT') : '—'}
                  </td>
                </tr>
              ))}
              {productStats.length === 0 && (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Nessun dato.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
