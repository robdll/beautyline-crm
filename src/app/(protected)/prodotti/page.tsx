import { connectDB } from '@/lib/mongodb';
import Product from '@/models/Product';

export const metadata = { title: 'Prodotti' };
export const dynamic = 'force-dynamic';

export default async function ProdottiPage() {
  await connectDB();
  const products = await Product.find({})
    .select('brand type name cost variants')
    .sort({ brand: 1, type: 1, name: 1 })
    .lean();

  const grouped = new Map<string, typeof products>();
  for (const p of products) {
    const key = `${p.brand} — ${p.type}`;
    grouped.set(key, [...(grouped.get(key) ?? []), p]);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="heading-brand text-2xl font-bold">Prodotti</h1>
        <p className="text-sm text-gray-500 mt-1">
          Catalogo condiviso con la webapp (sola consultazione). Le vendite si registrano dalla prenotazione o dalla
          pagina Vendite.
        </p>
      </div>

      {[...grouped.entries()].map(([group, list]) => (
        <section key={group}>
          <h2 className="heading-brand font-bold mb-2">{group}</h2>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-100">
                  <th className="px-4 py-3 font-medium">Prodotto</th>
                  <th className="px-4 py-3 font-medium">Prezzo base</th>
                  <th className="px-4 py-3 font-medium">Varianti</th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={String(p._id)} className="border-b border-gray-50 hover:bg-muted">
                    <td className="px-4 py-3 font-medium">{p.name}</td>
                    <td className="px-4 py-3">€ {p.cost.toFixed(2)}</td>
                    <td className="px-4 py-3 text-gray-500">
                      {p.variants?.length
                        ? p.variants.map((v) => `${v.value} ${v.unit} (€ ${v.cost.toFixed(2)})`).join(', ')
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      {products.length === 0 && <p className="text-gray-400">Nessun prodotto nel database condiviso.</p>}
    </div>
  );
}
