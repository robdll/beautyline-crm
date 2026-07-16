'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/shared/Button';
import { Alert } from '@/components/shared/Alert';
import { Modal } from '@/components/shared/Modal';
import { Field } from '@/components/shared/Field';

interface Cabin {
  _id: string;
  name: string;
  notes?: string;
}

export default function CabinsClient() {
  const [cabins, setCabins] = useState<Cabin[]>([]);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Cabin | null>(null);
  const [form, setForm] = useState({ name: '', notes: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch('/api/cabins');
    if (res.ok) setCabins((await res.json()).cabins);
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm({ name: '', notes: '' });
    setModalOpen(true);
  }

  function openEdit(cabin: Cabin) {
    setEditing(cabin);
    setForm({ name: cabin.name, notes: cabin.notes ?? '' });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch(editing ? `/api/cabins/${editing._id}` : '/api/cabins', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Errore durante il salvataggio.');
        return;
      }
      setModalOpen(false);
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(cabin: Cabin) {
    if (!confirm(`Eliminare la cabina "${cabin.name}"?`)) return;
    const res = await fetch(`/api/cabins/${cabin._id}`, { method: 'DELETE' });
    if (res.ok) await load();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="heading-brand text-2xl font-bold">Cabine</h1>
        <Button size="sm" onClick={openCreate}>Nuova cabina</Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto max-w-3xl">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b border-gray-100">
              <th className="px-4 py-3 font-medium">Nome</th>
              <th className="px-4 py-3 font-medium">Note</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {cabins.map((c) => (
              <tr key={c._id} className="border-b border-gray-50 hover:bg-muted">
                <td className="px-4 py-3">
                  <Link href={`/cabine/${c._id}`} className="font-medium text-purple hover:underline">
                    {c.name}
                  </Link>
                </td>
                <td className="px-4 py-3 max-w-[300px] truncate" title={c.notes}>{c.notes || '—'}</td>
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
            {cabins.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-gray-400">
                  Nessuna cabina.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title={editing ? 'Modifica cabina' : 'Nuova cabina'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <Alert type="error">{error}</Alert>}
          <Field label="Nome *">
            <input required className="input-base" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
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
