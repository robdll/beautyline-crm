import { NextResponse } from 'next/server';
import { runDailyReminders } from '@/server/services/reminderService';

/** Invocato da Vercel Cron (vedi vercel.json). */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get('authorization');
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Non autorizzato.' }, { status: 401 });
  }

  const result = await runDailyReminders();
  return NextResponse.json(result);
}
