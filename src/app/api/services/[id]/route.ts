import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import Service from '@/models/Service';
import { requireUser } from '@/lib/guards';
import { readJsonBody } from '@/lib/request';

/**
 * Il gestionale modifica SOLO i campi legati alla prenotazione.
 * L'anagrafica completa dei servizi resta nell'admin di beautyline-webapp.
 */
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireUser();
  if (error) return error;
  const { id } = await params;

  const body = await readJsonBody(request);
  if (!body) return NextResponse.json({ error: 'Body non valido.' }, { status: 400 });

  await connectDB();
  const service = await Service.findById(id);
  if (!service) return NextResponse.json({ error: 'Servizio non trovato.' }, { status: 404 });

  if ('durationMinutes' in body) {
    const v = body.durationMinutes;
    service.durationMinutes = v === null || v === '' ? null : Number(v);
  }
  if (typeof body.requiredEmployeeType === 'string') {
    service.requiredEmployeeType = body.requiredEmployeeType.trim();
  }
  if ('promoPrice' in body) {
    const v = body.promoPrice;
    service.promoPrice = v === null || v === '' ? null : Number(v);
  }

  await service.save();
  return NextResponse.json({ service });
}
