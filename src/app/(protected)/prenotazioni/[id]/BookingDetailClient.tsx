'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/shared/Button';
import { Alert } from '@/components/shared/Alert';
import { Field } from '@/components/shared/Field';
import { minutesToTime, formatDateKey } from '@/lib/dates';

interface RelatedBooking {
  id: string;
  serviceName: string;
  employeeName: string;
}

interface BookingView {
  id: string;
  date: string;
  startMinutes: number;
  endMinutes: number;
  price: number;
  serviceName: string;
  status: string;
  notes: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  employeeId: string;
  employeeName: string;
  cabinName: string;
  related: RelatedBooking[];
}

interface Product {
  _id: string;
  brand: string;
  name: string;
  cost: number;
  variants: { cost: number; unit: string; value: number }[];
}

interface Sale {
  _id: string;
  productName: string;
  variantLabel: string;
  quantity: number;
  unitPrice: number;
}

const STATUS_LABELS: Record<string, string> = {
  scheduled: 'Prenotata',
  completed: 'Completata',
  cancelled: 'Cancellata',
  'no-show': 'Non presentata',
};

export default function BookingDetailClient({ booking }: { booking: BookingView }) {
  const router = useRouter();
  const [status, setStatus] = useState(booking.status);
  const [notes, setNotes] = useState(booking.notes);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [saleForm, setSaleForm] = useState({ productId: '', variantLabel: '', quantity: '1', unitPrice: '' });
  const [saleError, setSaleError] = useState('');

  const loadSales = useCallback(async () => {
    const res = await fetch(`/api/product-sales?bookingId=${booking.id}`);
    if (res.ok) setSales((await res.json()).sales);
  }, [booking.id]);

  useEffect(() => {
    const t = setTimeout(loadSales, 0);
    fetch('/api/products').then(async (res) => {
      if (res.ok) setProducts((await res.json()).products);
    });
    return () => clearTimeout(t);
  }, [loadSales]);

  async function handleSave() {
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, notes }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Errore durante il salvataggio.');
        return;
      }
      setSaved(true);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  const selectedProduct = products.find((p) => p._id === saleForm.productId);

  function onProductChange(productId: string) {
    const product = products.find((p) => p._id === productId);
    setSaleForm({
      productId,
      variantLabel: '',
      quantity: '1',
      unitPrice: product ? String(product.cost) : '',
    });
  }

  function onVariantChange(variantLabel: string) {
    const variant = selectedProduct?.variants.find((v) => `${v.value} ${v.unit}` === variantLabel);
    setSaleForm((f) => ({
      ...f,
      variantLabel,
      unitPrice: variant ? String(variant.cost) : selectedProduct ? String(selectedProduct.cost) : f.unitPrice,
    }));
  }

  async function handleAddSale(e: React.FormEvent) {
    e.preventDefault();
    setSaleError('');
    const res = await fetch('/api/product-sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: saleForm.productId,
        variantLabel: saleForm.variantLabel,
        quantity: Number(saleForm.quantity),
        unitPrice: saleForm.unitPrice === '' ? undefined : Number(saleForm.unitPrice),
        customerId: booking.customerId,
        employeeId: booking.employeeId,
        bookingId: booking.id,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setSaleError(data.error ?? 'Errore durante la registrazione.');
      return;
    }
    setSaleForm({ productId: '', variantLabel: '', quantity: '1', unitPrice: '' });
    await loadSales();
  }

  async function handleDeleteSale(sale: Sale) {
    if (!confirm(`Rimuovere la vendita di "${sale.productName}"?`)) return;
    const res = await fetch(`/api/product-sales/${sale._id}`, { method: 'DELETE' });
    if (res.ok) await loadSales();
  }

  const salesTotal = sales.reduce((sum, s) => sum + s.quantity * s.unitPrice, 0);

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="heading-brand text-2xl font-bold">Prenotazione</h1>
        <Link href={`/calendario?date=${booking.date}`} className="text-purple hover:underline text-sm">
          ← Torna al calendario
        </Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex flex-col gap-4">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-gray-500">Cliente</p>
            <p className="font-semibold">
              <Link href={`/clienti/${booking.customerId}`} className="text-purple hover:underline">
                {booking.customerName}
              </Link>
            </p>
            {booking.customerPhone && <p className="text-gray-500">{booking.customerPhone}</p>}
          </div>
          <div>
            <p className="text-gray-500">Trattamento</p>
            <p className="font-semibold">{booking.serviceName}</p>
            <p className="text-gray-500">€ {booking.price.toFixed(2)}</p>
          </div>
          <div>
            <p className="text-gray-500">Quando</p>
            <p className="font-semibold capitalize">{formatDateKey(booking.date)}</p>
            <p className="text-gray-500">
              {minutesToTime(booking.startMinutes)} – {minutesToTime(booking.endMinutes)}
            </p>
          </div>
          <div>
            <p className="text-gray-500">Operatrice</p>
            <p className="font-semibold">{booking.employeeName}</p>
          </div>
          <div>
            <p className="text-gray-500">Cabina</p>
            <p className="font-semibold">{booking.cabinName}</p>
          </div>
        </div>

        {booking.related.length > 0 && (
          <div className="text-sm bg-muted rounded-lg p-3">
            <p className="text-gray-500 mb-1">Stesso appuntamento (altre operatrici):</p>
            {booking.related.map((r) => (
              <p key={r.id}>
                <Link href={`/prenotazioni/${r.id}`} className="text-purple hover:underline">
                  {r.serviceName} — {r.employeeName}
                </Link>
              </p>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex flex-col gap-4">
        <h2 className="heading-brand font-bold">Stato e note</h2>
        {error && <Alert type="error">{error}</Alert>}
        {saved && <Alert type="success">Salvato.</Alert>}
        <Field label="Stato">
          <select className="input-base" value={status} onChange={(e) => setStatus(e.target.value)}>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </Field>
        <Field label="Note del servizio">
          <textarea className="input-base" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
        <Button size="sm" onClick={handleSave} disabled={saving}>
          {saving ? 'Salvataggio…' : 'Salva modifiche'}
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex flex-col gap-4">
        <h2 className="heading-brand font-bold">Prodotti venduti</h2>
        {saleError && <Alert type="error">{saleError}</Alert>}

        {sales.length > 0 && (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b border-gray-100">
                <th className="py-2 font-medium">Prodotto</th>
                <th className="py-2 font-medium">Variante</th>
                <th className="py-2 font-medium">Qta</th>
                <th className="py-2 font-medium">Prezzo</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s._id} className="border-b border-gray-50">
                  <td className="py-2">{s.productName}</td>
                  <td className="py-2">{s.variantLabel || '—'}</td>
                  <td className="py-2">{s.quantity}</td>
                  <td className="py-2">€ {(s.quantity * s.unitPrice).toFixed(2)}</td>
                  <td className="py-2 text-right">
                    <button onClick={() => handleDeleteSale(s)} className="text-red-600 hover:underline cursor-pointer">
                      Rimuovi
                    </button>
                  </td>
                </tr>
              ))}
              <tr>
                <td colSpan={3} className="py-2 font-semibold text-right">Totale</td>
                <td className="py-2 font-semibold">€ {salesTotal.toFixed(2)}</td>
                <td />
              </tr>
            </tbody>
          </table>
        )}

        <form onSubmit={handleAddSale} className="grid grid-cols-2 md:grid-cols-5 gap-3 items-end">
          <div className="col-span-2">
            <Field label="Prodotto">
              <select required className="input-base" value={saleForm.productId} onChange={(e) => onProductChange(e.target.value)}>
                <option value="" disabled>Seleziona…</option>
                {products.map((p) => (
                  <option key={p._id} value={p._id}>{p.brand} — {p.name}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Variante">
            <select
              className="input-base"
              value={saleForm.variantLabel}
              onChange={(e) => onVariantChange(e.target.value)}
              disabled={!selectedProduct?.variants.length}
            >
              <option value="">Base</option>
              {selectedProduct?.variants.map((v) => {
                const label = `${v.value} ${v.unit}`;
                return <option key={label} value={label}>{label}</option>;
              })}
            </select>
          </Field>
          <Field label="Qta">
            <input
              type="number"
              min={1}
              required
              className="input-base"
              value={saleForm.quantity}
              onChange={(e) => setSaleForm({ ...saleForm, quantity: e.target.value })}
            />
          </Field>
          <Field label="Prezzo unit. (€)">
            <input
              type="number"
              min={0}
              step="0.01"
              className="input-base"
              value={saleForm.unitPrice}
              onChange={(e) => setSaleForm({ ...saleForm, unitPrice: e.target.value })}
            />
          </Field>
          <div className="col-span-2 md:col-span-5">
            <Button type="submit" size="sm" variant="outline">Registra vendita</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
