'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/shared/Button';
import { Alert } from '@/components/shared/Alert';
import { Modal } from '@/components/shared/Modal';
import { Field } from '@/components/shared/Field';

interface Service {
  _id: string;
  type: string;
  name: string;
  cost: number;
  isPromo: boolean;
  durationMinutes?: number | null;
  requiredEmployeeType?: string;
  promoPrice?: number | null;
}

interface EmployeeType {
  _id: string;
  name: string;
}

export default function ServicesClient() {
  const [services, setServices] = useState<Service[]>([]);
  const [types, setTypes] = useState<EmployeeType[]>([]);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Service | null>(null);
  const [form, setForm] = useState({ durationMinutes: '', requiredEmployeeType: '', promoPrice: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [servicesRes, typesRes] = await Promise.all([fetch('/api/services'), fetch('/api/employee-types')]);
    if (servicesRes.ok) setServices((await servicesRes.json()).services);
    if (typesRes.ok) setTypes((await typesRes.json()).types);
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  function openEdit(service: Service) {
    setEditing(service);
    setForm({
      durationMinutes: service.durationMinutes != null ? String(service.durationMinutes) : '',
      requiredEmployeeType: service.requiredEmployeeType ?? '',
      promoPrice: service.promoPrice != null ? String(service.promoPrice) : '',
    });
    setError('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError('');
    try {
      const res = await fetch(`/api/services/${editing._id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          durationMinutes: form.durationMinutes === '' ? null : Number(form.durationMinutes),
          requiredEmployeeType: form.requiredEmployeeType,
          promoPrice: form.promoPrice === '' ? null : Number(form.promoPrice),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Errore durante il salvataggio.');
        return;
      }
      setEditing(null);
      await load();
    } finally {
      setSaving(false);
    }
  }

  const grouped = services.reduce<Record<string, Service[]>>((acc, s) => {
    (acc[s.type] ??= []).push(s);
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="heading-brand text-2xl font-bold">Servizi</h1>
        <p className="text-sm text-gray-500 mt-1">
          L&apos;anagrafica completa si gestisce nell&apos;admin della webapp. Qui si impostano i dati necessari alla
          prenotazione: durata, tipo di operatrice richiesto e prezzo promozionale.
        </p>
      </div>

      {Object.entries(grouped).map(([type, list]) => (
        <section key={type}>
          <h2 className="heading-brand font-bold mb-2">{type}</h2>
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-gray-500 border-b border-gray-100">
                  <th className="px-4 py-3 font-medium">Servizio</th>
                  <th className="px-4 py-3 font-medium">Prezzo</th>
                  <th className="px-4 py-3 font-medium">Prezzo promo</th>
                  <th className="px-4 py-3 font-medium">Durata</th>
                  <th className="px-4 py-3 font-medium">Operatrice richiesta</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s._id} className="border-b border-gray-50 hover:bg-muted">
                    <td className="px-4 py-3 font-medium">{s.name}</td>
                    <td className="px-4 py-3">€ {s.cost.toFixed(2)}</td>
                    <td className="px-4 py-3">{s.promoPrice != null ? `€ ${s.promoPrice.toFixed(2)}` : '—'}</td>
                    <td className="px-4 py-3">
                      {s.durationMinutes ? (
                        `${s.durationMinutes} min`
                      ) : (
                        <span className="text-amber-600">da impostare</span>
                      )}
                    </td>
                    <td className="px-4 py-3">{s.requiredEmployeeType || 'Qualsiasi'}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => openEdit(s)} className="text-primary hover:underline cursor-pointer">
                        Modifica
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      {services.length === 0 && (
        <p className="text-gray-400">Nessun servizio nel database condiviso.</p>
      )}

      <Modal open={editing !== null} title={editing?.name ?? ''} onClose={() => setEditing(null)}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <Alert type="error">{error}</Alert>}
          <Field label="Durata (minuti)">
            <input
              type="number"
              min={0}
              step={5}
              className="input-base"
              value={form.durationMinutes}
              onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })}
            />
          </Field>
          <Field label="Tipo di operatrice richiesto">
            <select
              className="input-base"
              value={form.requiredEmployeeType}
              onChange={(e) => setForm({ ...form, requiredEmployeeType: e.target.value })}
            >
              <option value="">Qualsiasi</option>
              {types.map((t) => (
                <option key={t._id} value={t.name}>{t.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Prezzo promozionale (vuoto = nessuna promo)">
            <input
              type="number"
              min={0}
              step="0.01"
              className="input-base"
              value={form.promoPrice}
              onChange={(e) => setForm({ ...form, promoPrice: e.target.value })}
            />
          </Field>
          <Button type="submit" disabled={saving}>
            {saving ? 'Salvataggio…' : 'Salva'}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
