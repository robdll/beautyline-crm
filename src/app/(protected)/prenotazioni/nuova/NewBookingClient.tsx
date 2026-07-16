'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/shared/Button';
import { Alert } from '@/components/shared/Alert';
import { Field } from '@/components/shared/Field';

interface Customer {
  _id: string;
  name: string;
  phone?: string;
}

interface Service {
  _id: string;
  type: string;
  name: string;
  cost: number;
  durationMinutes?: number | null;
  requiredEmployeeType?: string;
  promoPrice?: number | null;
}

interface Employee {
  _id: string;
  name: string;
  active: boolean;
  typeId: { _id: string; name: string } | string;
}

interface Cabin {
  _id: string;
  name: string;
}

interface Row {
  serviceId: string;
  employeeId: string;
  cabinId: string;
  price: string;
  durationMinutes: string;
}

const emptyRow: Row = { serviceId: '', employeeId: '', cabinId: '', price: '', durationMinutes: '' };

export default function NewBookingClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [cabins, setCabins] = useState<Cabin[]>([]);

  const [customerId, setCustomerId] = useState('');
  const [date, setDate] = useState(searchParams.get('date') ?? new Date().toISOString().slice(0, 10));
  const [time, setTime] = useState(searchParams.get('time') ?? '09:00');
  const [notes, setNotes] = useState('');
  const [rows, setRows] = useState<Row[]>([{ ...emptyRow, employeeId: searchParams.get('employeeId') ?? '' }]);

  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      const [c, s, e, k] = await Promise.all([
        fetch('/api/customers').then((r) => r.json()),
        fetch('/api/services').then((r) => r.json()),
        fetch('/api/employees').then((r) => r.json()),
        fetch('/api/cabins').then((r) => r.json()),
      ]);
      setCustomers(c.customers ?? []);
      setServices(s.services ?? []);
      setEmployees((e.employees ?? []).filter((emp: Employee) => emp.active));
      setCabins(k.cabins ?? []);
    })();
  }, []);

  const servicesById = useMemo(() => new Map(services.map((s) => [s._id, s])), [services]);

  function employeesForService(serviceId: string): Employee[] {
    const service = servicesById.get(serviceId);
    if (!service?.requiredEmployeeType) return employees;
    return employees.filter(
      (e) => typeof e.typeId === 'object' && e.typeId?.name === service.requiredEmployeeType
    );
  }

  function updateRow(index: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  function onServiceChange(index: number, serviceId: string) {
    const service = servicesById.get(serviceId);
    const effectivePrice =
      service ? (service.promoPrice != null ? service.promoPrice : service.cost) : '';
    updateRow(index, {
      serviceId,
      price: effectivePrice === '' ? '' : String(effectivePrice),
      durationMinutes: service?.durationMinutes ? String(service.durationMinutes) : '',
      employeeId: '',
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const [h, m] = time.split(':').map(Number);
      const payload = {
        customerId,
        date,
        startMinutes: h * 60 + m,
        notes,
        rows: rows.map((r) => ({
          serviceId: r.serviceId,
          employeeId: r.employeeId,
          cabinId: r.cabinId,
          price: r.price === '' ? undefined : Number(r.price),
          durationMinutes: r.durationMinutes === '' ? undefined : Number(r.durationMinutes),
        })),
      };
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Errore durante il salvataggio.');
        return;
      }
      router.push(`/calendario?date=${date}`);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <h1 className="heading-brand text-2xl font-bold">Nuova prenotazione</h1>

      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        {error && <Alert type="error">{error}</Alert>}

        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex flex-col gap-4">
          <Field label="Cliente *">
            <select required className="input-base" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="" disabled>Seleziona cliente…</option>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}{c.phone ? ` (${c.phone})` : ''}
                </option>
              ))}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Data *">
              <input type="date" required className="input-base" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Ora inizio *">
              <input type="time" required step={300} className="input-base" value={time} onChange={(e) => setTime(e.target.value)} />
            </Field>
          </div>
          <Field label="Note">
            <textarea className="input-base" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </div>

        {rows.map((row, index) => {
          const service = servicesById.get(row.serviceId);
          return (
            <div key={index} className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h2 className="heading-brand font-bold">
                  Servizio {rows.length > 1 ? index + 1 : ''}
                </h2>
                {rows.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setRows((prev) => prev.filter((_, i) => i !== index))}
                    className="text-red-600 text-sm hover:underline cursor-pointer"
                  >
                    Rimuovi
                  </button>
                )}
              </div>
              <Field label="Trattamento *">
                <select required className="input-base" value={row.serviceId} onChange={(e) => onServiceChange(index, e.target.value)}>
                  <option value="" disabled>Seleziona trattamento…</option>
                  {services.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.type} — {s.name} (€ {(s.promoPrice ?? s.cost).toFixed(2)})
                    </option>
                  ))}
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-4">
                <Field label={`Operatrice *${service?.requiredEmployeeType ? ` (${service.requiredEmployeeType})` : ''}`}>
                  <select required className="input-base" value={row.employeeId} onChange={(e) => updateRow(index, { employeeId: e.target.value })}>
                    <option value="" disabled>Seleziona…</option>
                    {employeesForService(row.serviceId).map((emp) => (
                      <option key={emp._id} value={emp._id}>{emp.name}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Cabina *">
                  <select required className="input-base" value={row.cabinId} onChange={(e) => updateRow(index, { cabinId: e.target.value })}>
                    <option value="" disabled>Seleziona…</option>
                    {cabins.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Field label="Durata (minuti) *">
                  <input
                    type="number"
                    required
                    min={5}
                    step={5}
                    className="input-base"
                    value={row.durationMinutes}
                    onChange={(e) => updateRow(index, { durationMinutes: e.target.value })}
                  />
                </Field>
                <Field label="Prezzo (€) *">
                  <input
                    type="number"
                    required
                    min={0}
                    step="0.01"
                    className="input-base"
                    value={row.price}
                    onChange={(e) => updateRow(index, { price: e.target.value })}
                  />
                </Field>
              </div>
            </div>
          );
        })}

        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" size="sm" onClick={() => setRows((prev) => [...prev, { ...emptyRow }])}>
            + Aggiungi operatrice / servizio
          </Button>
          <Button type="submit" size="sm" disabled={saving}>
            {saving ? 'Salvataggio…' : 'Salva prenotazione'}
          </Button>
        </div>
        <p className="text-xs text-gray-400">
          Più servizi nello stesso appuntamento vengono salvati come prenotazioni distinte collegate (una per
          operatrice), con lo stesso orario di inizio.
        </p>
      </form>
    </div>
  );
}
