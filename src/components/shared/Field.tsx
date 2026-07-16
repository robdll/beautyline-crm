'use client';

import React from 'react';

interface FieldProps {
  label: string;
  children: React.ReactNode;
}

/** Wrapper etichetta + controllo per i form del gestionale. */
export function Field({ label, children }: FieldProps) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
      {label}
      {children}
    </label>
  );
}
