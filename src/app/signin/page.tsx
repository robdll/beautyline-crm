'use client';

import { Suspense, useState } from 'react';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/shared/Button';
import { Alert } from '@/components/shared/Alert';

function SigninForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/signin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? 'Errore di accesso.');
        return;
      }
      router.push(searchParams.get('callbackUrl') ?? '/calendario');
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {error && <Alert type="error">{error}</Alert>}
      <label className="flex flex-col gap-1 text-sm font-medium">
        Email
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input-base"
          autoComplete="email"
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Password
        <input
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input-base"
          autoComplete="current-password"
        />
      </label>
      <Button type="submit" disabled={loading}>
        {loading ? 'Accesso in corso…' : 'Accedi'}
      </Button>
    </form>
  );
}

export default function SigninPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-muted px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
        <div className="flex flex-col items-center gap-2 mb-8">
          <Image src="/images/logo-bl.png" alt="BeautyLine" width={64} height={64} />
          <h1 className="heading-brand text-xl font-bold uppercase tracking-wider">Gestionale</h1>
          <p className="text-sm text-gray-500">Accedi con le credenziali del centro</p>
        </div>
        <Suspense>
          <SigninForm />
        </Suspense>
      </div>
    </div>
  );
}
