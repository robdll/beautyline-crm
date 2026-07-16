/**
 * Il gestionale lavora sempre nel fuso del salone (Europe/Rome).
 * Le prenotazioni sono salvate come data "a muro" (YYYY-MM-DD) + minuti dalla mezzanotte,
 * così query per giorno, controlli di sovrapposizione e promemoria sono deterministici
 * indipendentemente dal fuso del server.
 */

export const SALON_TIMEZONE = 'Europe/Rome';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateKey(value: string): boolean {
  return DATE_RE.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/** Data odierna (YYYY-MM-DD) nel fuso del salone. */
export function todayKey(): string {
  return dateKeyWithOffset(0);
}

/** Data odierna + offset giorni (YYYY-MM-DD) nel fuso del salone. */
export function dateKeyWithOffset(days: number): string {
  const now = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: SALON_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

export function addDaysToKey(dateKey: string, days: number): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "HH:MM" -> minuti dalla mezzanotte. Ritorna null se non valido. */
export function parseTimeToMinutes(time: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!m) return null;
  const hours = Number(m[1]);
  const minutes = Number(m[2]);
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/** Minuti dalla mezzanotte -> "HH:MM". */
export function minutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Formatta YYYY-MM-DD in una data leggibile italiana (es. "gio 16 lug 2026"). */
export function formatDateKey(dateKey: string, opts?: Intl.DateTimeFormatOptions): string {
  const d = new Date(`${dateKey}T12:00:00Z`);
  return new Intl.DateTimeFormat('it-IT', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...opts,
  }).format(d);
}
