'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/shared/Button';
import { Alert } from '@/components/shared/Alert';
import { Modal } from '@/components/shared/Modal';
import { Field } from '@/components/shared/Field';

interface EmployeeType {
  _id: string;
  name: string;
}

interface Employee {
  _id: string;
  name: string;
  phone?: string;
  typeId: EmployeeType | string;
  color: string;
  active: boolean;
}

const emptyForm = { name: '', phone: '', typeId: '', color: '#8B66A9', active: true };

export default function EmployeesClient() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [types, setTypes] = useState<EmployeeType[]>([]);
  const [error, setError] = useState('');
  const [typeError, setTypeError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');

  const load = useCallback(async () => {
    const [empRes, typesRes] = await Promise.all([fetch('/api/employees'), fetch('/api/employee-types')]);
    if (empRes.ok) setEmployees((await empRes.json()).employees);
    if (typesRes.ok) setTypes((await typesRes.json()).types);
  }, []);

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  function openCreate() {
    setEditing(null);
    setForm({ ...emptyForm, typeId: types[0]?._id ?? '' });
    setError('');
    setModalOpen(true);
  }

  function openEdit(employee: Employee) {
    setEditing(employee);
    setForm({
      name: employee.name,
      phone: employee.phone ?? '',
      typeId: typeof employee.typeId === 'object' ? employee.typeId._id : employee.typeId,
      color: employee.color,
      active: employee.active,
    });
    setError('');
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch(editing ? `/api/employees/${editing._id}` : '/api/employees', {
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

  async function handleDelete(employee: Employee) {
    if (!confirm(`Eliminare la dipendente "${employee.name}"?`)) return;
    const res = await fetch(`/api/employees/${employee._id}`, { method: 'DELETE' });
    if (res.ok) await load();
  }

  async function handleAddType(e: React.FormEvent) {
    e.preventDefault();
    setTypeError('');
    if (!newTypeName.trim()) return;
    const res = await fetch('/api/employee-types', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newTypeName }),
    });
    const data = await res.json();
    if (!res.ok) {
      setTypeError(data.error ?? 'Errore.');
      return;
    }
    setNewTypeName('');
    await load();
  }

  async function handleDeleteType(type: EmployeeType) {
    if (!confirm(`Eliminare il tipo "${type.name}"?`)) return;
    const res = await fetch(`/api/employee-types/${type._id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      setTypeError(data.error ?? 'Errore.');
      return;
    }
    setTypeError('');
    await load();
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="heading-brand text-2xl font-bold">Dipendenti</h1>
        <Button size="sm" onClick={openCreate}>Nuova dipendente</Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-gray-500 border-b border-gray-100">
              <th className="px-4 py-3 font-medium">Nome</th>
              <th className="px-4 py-3 font-medium">Tipo</th>
              <th className="px-4 py-3 font-medium">Telefono</th>
              <th className="px-4 py-3 font-medium">Stato</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {employees.map((e) => (
              <tr key={e._id} className="border-b border-gray-50 hover:bg-muted">
                <td className="px-4 py-3">
                  <span className="inline-block w-3 h-3 rounded-full mr-2 align-middle" style={{ backgroundColor: e.color }} />
                  <Link href={`/dipendenti/${e._id}`} className="font-medium text-purple hover:underline">
                    {e.name}
                  </Link>
                </td>
                <td className="px-4 py-3">{typeof e.typeId === 'object' ? e.typeId?.name : '—'}</td>
                <td className="px-4 py-3">{e.phone || '—'}</td>
                <td className="px-4 py-3">
                  <span className={e.active ? 'text-green-600' : 'text-gray-400'}>
                    {e.active ? 'Attiva' : 'Non attiva'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <button onClick={() => openEdit(e)} className="text-primary hover:underline cursor-pointer mr-3">
                    Modifica
                  </button>
                  <button onClick={() => handleDelete(e)} className="text-red-600 hover:underline cursor-pointer">
                    Elimina
                  </button>
                </td>
              </tr>
            ))}
            {employees.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  Nessuna dipendente.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <section className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 max-w-xl">
        <h2 className="heading-brand font-bold mb-4">Tipi di dipendente</h2>
        {typeError && <Alert type="error" className="mb-4">{typeError}</Alert>}
        <ul className="flex flex-wrap gap-2 mb-4">
          {types.map((t) => (
            <li key={t._id} className="inline-flex items-center gap-2 bg-muted border border-gray-200 rounded-full px-4 py-1.5 text-sm">
              {t.name}
              <button
                onClick={() => handleDeleteType(t)}
                className="text-gray-400 hover:text-red-600 cursor-pointer"
                aria-label={`Elimina ${t.name}`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
        <form onSubmit={handleAddType} className="flex gap-2">
          <input
            className="input-base"
            placeholder="Nuovo tipo (es. Onicotecnica)"
            value={newTypeName}
            onChange={(e) => setNewTypeName(e.target.value)}
          />
          <Button type="submit" size="sm" variant="outline">Aggiungi</Button>
        </form>
      </section>

      <Modal open={modalOpen} title={editing ? 'Modifica dipendente' : 'Nuova dipendente'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error && <Alert type="error">{error}</Alert>}
          <Field label="Nome *">
            <input required className="input-base" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Tipo *">
              <select required className="input-base" value={form.typeId} onChange={(e) => setForm({ ...form, typeId: e.target.value })}>
                <option value="" disabled>Seleziona…</option>
                {types.map((t) => (
                  <option key={t._id} value={t._id}>{t.name}</option>
                ))}
              </select>
            </Field>
            <Field label="Telefono (es. +39333…)">
              <input className="input-base" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Field label="Colore calendario">
              <input type="color" className="input-base h-10 p-1" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} />
            </Field>
            <Field label="Stato">
              <select className="input-base" value={form.active ? '1' : '0'} onChange={(e) => setForm({ ...form, active: e.target.value === '1' })}>
                <option value="1">Attiva</option>
                <option value="0">Non attiva</option>
              </select>
            </Field>
          </div>
          <Button type="submit" disabled={saving}>
            {saving ? 'Salvataggio…' : 'Salva'}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
