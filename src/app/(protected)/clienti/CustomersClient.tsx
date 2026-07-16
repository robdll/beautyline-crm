'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/shared/Button';
import { Alert } from '@/components/shared/Alert';
import { Modal } from '@/components/shared/Modal';
import { Field } from '@/components/shared/Field';

interface Customer {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  gender?: string;
  birthDate?: string | null;
  notes?: string;
}

const emptyForm = { name: '', email: '', phone: '', gender: '', birthDate: '', notes: '' };

export default function CustomersClient() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async (q: string) => {
    const res = await fetch(`/api/customers${q ? `?q=${encodeURIComponent(q)}` : ''}`);
    if (res.ok) {
      const data = await res.json();
      setCustomers(data.customers);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(search), 250);
    return () => clearTimeout(t);
  }, [search, load]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(customer: Customer) {
    setEditing(customer);
    setForm({
      name: customer.name,
      email: customer.email ?? '',
      phone: customer.phone ?? '',
      gender: customer.gender ?? '',
      birthDate: customer.birthDate ? customer.birthDate.slice(0, 10) : '',
      notes: customer.notes ?? '',
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const payload = { ...form, birthDate: form.birthDate || null };
      const res = await fetch(editing ? `/api/customers/${editing._id}` : '/api/customers', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Errore durante il salvataggio.');
        return;
      }
      setModalOpen(false);
      await load(search);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(customer: Customer) {
    if (!confirm(`Eliminare la cliente "${customer.name}"?`)) return;
    const res = await fetch(`/api/customers/${customer._id}`, { method: 'DELETE' });
    if (res.ok) await load(search);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="heading-brand text-2xl font-bold">Clienti</h1>
        <Button size="sm" onClick={openCreate}>Nuova cliente</Button>
      </div>

      <input
        type="search"
        placeholder="Cerca per nome…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="input-base max-w-sm"
      />

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b border-gray-100">
              <th className="px-4 py-3 font-medium">Nome</th>
              <th className="px-4 py-3 font-medium">Telefono</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Nascita</th>
              <th className="px-4 py-3 font-medium">Note</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c._id} className="border-b border-gray-50 hover:bg-muted">
                <td className="px-4 py-3">
                  <Link href={`/clienti/${c._id}`} className="font-medium text-purple hover:underline">
                    {c.name}
                  </Link>
                </td>
                <td className="px-4 py-3">{c.phone || '—'}</td>
                <td className="px-4 py-3">{c.email || '—'}</td>
                <td className="px-4 py-3">
                  {c.birthDate ? new Date(c.birthDate).toLocaleDateString('it-IT') : '—'}
                </td>
                <td className="px-4 py-3 max-w-[200px] truncate" title={c.notes}>{c.notes || '—'}</td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button onClick={() => openEdit(c)} className="text-primary hover:underline cursor-pointer mr-3">
                    Modifica
                  </button>
                  <button onClick={() => handleDelete(c)} className="text-red-600 hover:underline cursor-pointer">
                    Elimina
                  </button>
                </td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400">
                  Nessuna cliente trovata.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title={editing ? 'Modifica cliente' : 'Nuova cliente'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <Alert type="error">{error}</Alert>}
          <Field label="Nome *">
            <input required className="input-base" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Telefono (es. +39333…)">
              <input className="input-base" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
            <Field label="Email">
              <input type="email" className="input-base" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Sesso">
              <select className="input-base" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="">—</option>
                <option value="F">F</option>
                <option value="M">M</option>
                <option value="Altro">Altro</option>
              </select>
            </Field>
            <Field label="Data di nascita">
              <input type="date" className="input-base" value={form.birthDate} onChange={(e) => setForm({ ...form, birthDate: e.target.value })} />
            </Field>
          </div>
          <Field label="Note">
            <textarea className="input-base" rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <Button type="submit" disabled={saving}>
            {saving ? 'Salvataggio…' : 'Salva'}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
