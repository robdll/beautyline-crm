'use client';

import Link from 'next/link';
import { minutesToTime } from '@/lib/dates';

export interface CalendarEmployee {
  id: string;
  name: string;
  color: string;
}

export interface CalendarBooking {
  id: string;
  employeeId: string;
  startMinutes: number;
  endMinutes: number;
  customerName: string;
  serviceName: string;
  cabinName: string;
  status: string;
}

interface DayCalendarProps {
  date: string;
  employees: CalendarEmployee[];
  bookings: CalendarBooking[];
  openingMinutes: number;
  closingMinutes: number;
}

const SLOT_MINUTES = 15;
const SLOT_HEIGHT_PX = 16;

/**
 * Calendario giornaliero a colonne per operatrice, costruito con CSS grid:
 * una riga per ogni slot da 15 minuti, una colonna per operatrice.
 */
export default function DayCalendar({
  date,
  employees,
  bookings,
  openingMinutes,
  closingMinutes,
}: DayCalendarProps) {
  // Estende l'orario visibile se una prenotazione esce dall'apertura standard.
  const minStart = Math.min(openingMinutes, ...bookings.map((b) => b.startMinutes));
  const maxEnd = Math.max(closingMinutes, ...bookings.map((b) => b.endMinutes));
  const gridStart = Math.floor(minStart / 60) * 60;
  const gridEnd = Math.ceil(maxEnd / 60) * 60;
  const totalSlots = (gridEnd - gridStart) / SLOT_MINUTES;

  const hourMarks: number[] = [];
  for (let m = gridStart; m < gridEnd; m += 60) hourMarks.push(m);

  function slotIndex(minutes: number) {
    return Math.round((minutes - gridStart) / SLOT_MINUTES);
  }

  const statusStyles: Record<string, string> = {
    cancelled: 'opacity-40 line-through',
    'no-show': 'opacity-40',
    completed: 'ring-1 ring-green-500/50',
  };

  return (
    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
      <div
        className="grid min-w-fit"
        style={{
          gridTemplateColumns: `64px repeat(${employees.length}, minmax(180px, 1fr))`,
          gridTemplateRows: `48px repeat(${totalSlots}, ${SLOT_HEIGHT_PX}px)`,
        }}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200" style={{ gridColumn: 1, gridRow: 1 }} />
        {employees.map((employee, i) => (
          <div
            key={employee.id}
            className="sticky top-0 bg-white border-b border-gray-200 border-l border-l-gray-100 flex items-center justify-center gap-2 px-2"
            style={{ gridColumn: i + 2, gridRow: 1 }}
          >
            <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: employee.color }} />
            <span className="font-medium text-sm truncate">{employee.name}</span>
          </div>
        ))}

        {/* Griglia orari */}
        {hourMarks.map((m) => {
          const row = slotIndex(m) + 2;
          return (
            <div
              key={`label-${m}`}
              className="text-[11px] text-gray-400 text-right pr-2 -mt-1.5 border-t border-gray-100"
              style={{ gridColumn: 1, gridRow: `${row} / span 4` }}
            >
              {minutesToTime(m)}
            </div>
          );
        })}
        {employees.map((employee, col) =>
          hourMarks.map((m) => (
            <div
              key={`cell-${employee.id}-${m}`}
              className="border-t border-gray-100 border-l border-l-gray-50"
              style={{ gridColumn: col + 2, gridRow: `${slotIndex(m) + 2} / span 4` }}
            />
          ))
        )}

        {/* Prenotazioni */}
        {bookings.map((b) => {
          const col = employees.findIndex((e) => e.id === b.employeeId);
          if (col === -1) return null;
          const startRow = slotIndex(b.startMinutes) + 2;
          const span = Math.max(1, slotIndex(b.endMinutes) - slotIndex(b.startMinutes));
          const employee = employees[col];
          return (
            <Link
              key={b.id}
              href={`/prenotazioni/${b.id}`}
              className={`m-0.5 rounded-lg px-2 py-1 text-white text-xs overflow-hidden hover:opacity-90 transition-opacity ${statusStyles[b.status] ?? ''}`}
              style={{
                gridColumn: col + 2,
                gridRow: `${startRow} / span ${span}`,
                backgroundColor: employee.color,
              }}
              title={`${minutesToTime(b.startMinutes)}–${minutesToTime(b.endMinutes)} ${b.customerName} — ${b.serviceName}${b.cabinName ? ` (${b.cabinName})` : ''}`}
            >
              <div className="font-semibold truncate">
                {minutesToTime(b.startMinutes)} {b.customerName}
              </div>
              <div className="truncate opacity-90">{b.serviceName}</div>
              {b.cabinName && <div className="truncate opacity-75">{b.cabinName}</div>}
            </Link>
          );
        })}
      </div>

      {bookings.length === 0 && (
        <p className="text-center text-gray-400 text-sm py-4 border-t border-gray-100">
          Nessuna prenotazione per il {date}.
        </p>
      )}
    </div>
  );
}
