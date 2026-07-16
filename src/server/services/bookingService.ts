import { randomUUID } from 'node:crypto';
import { Types } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Booking, { type BookingStatus, BOOKING_STATUSES } from '@/models/Booking';
import Service from '@/models/Service';
import Employee from '@/models/Employee';
import EmployeeType from '@/models/EmployeeType';
import Cabin from '@/models/Cabin';
import Customer from '@/models/Customer';
import { isValidDateKey } from '@/lib/dates';

export class BookingError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

export interface BookingRowInput {
  serviceId: string;
  employeeId: string;
  cabinId: string;
  /** Prezzo opzionale: se assente si usa promoPrice ?? cost del servizio. */
  price?: number;
  /** Durata opzionale: se assente si usa durationMinutes del servizio. */
  durationMinutes?: number;
}

export interface CreateBookingInput {
  customerId: string;
  date: string;
  startMinutes: number;
  notes?: string;
  /** Piu' righe = appuntamento multi-operatrice: stessa ora, groupId condiviso. */
  rows: BookingRowInput[];
}

/** Prezzo effettivo di un servizio: promo se valorizzata, altrimenti costo pieno. */
export function effectiveServicePrice(service: { cost: number; promoPrice?: number | null }): number {
  return service.promoPrice != null && service.promoPrice >= 0 ? service.promoPrice : service.cost;
}

const ACTIVE_STATUSES: BookingStatus[] = ['scheduled', 'completed'];

async function assertNoConflicts(
  salonId: string,
  date: string,
  startMinutes: number,
  endMinutes: number,
  employeeId: string,
  cabinId: string,
  excludeBookingId?: string
) {
  const overlap = {
    salonId,
    date,
    status: { $in: ACTIVE_STATUSES },
    startMinutes: { $lt: endMinutes },
    endMinutes: { $gt: startMinutes },
    ...(excludeBookingId ? { _id: { $ne: excludeBookingId } } : {}),
  };

  const [employeeConflict, cabinConflict] = await Promise.all([
    Booking.findOne({ ...overlap, employeeId }).lean(),
    Booking.findOne({ ...overlap, cabinId }).lean(),
  ]);

  if (employeeConflict) {
    const employee = await Employee.findById(employeeId).lean();
    throw new BookingError(
      `L'operatrice ${employee?.name ?? ''} ha gia' una prenotazione sovrapposta in quell'orario.`,
      409
    );
  }
  if (cabinConflict) {
    const cabin = await Cabin.findById(cabinId).lean();
    throw new BookingError(
      `La cabina ${cabin?.name ?? ''} e' gia' occupata in quell'orario.`,
      409
    );
  }
}

export async function createBookings(salonId: string, input: CreateBookingInput) {
  await connectDB();

  if (!isValidDateKey(input.date)) throw new BookingError('Data non valida.');
  if (!Types.ObjectId.isValid(input.customerId)) throw new BookingError('Cliente non valido.');
  if (!input.rows.length) throw new BookingError('Aggiungi almeno un servizio.');
  if (input.startMinutes < 0 || input.startMinutes >= 24 * 60) {
    throw new BookingError('Orario non valido.');
  }

  const customer = await Customer.findOne({ _id: input.customerId, salonId }).lean();
  if (!customer) throw new BookingError('Cliente non trovato.', 404);

  // Prepara e valida ogni riga prima di scrivere.
  const prepared = [];
  for (const row of input.rows) {
    if (
      !Types.ObjectId.isValid(row.serviceId) ||
      !Types.ObjectId.isValid(row.employeeId) ||
      !Types.ObjectId.isValid(row.cabinId)
    ) {
      throw new BookingError('Riga prenotazione incompleta.');
    }

    const [service, employee, cabin] = await Promise.all([
      Service.findById(row.serviceId).lean(),
      Employee.findOne({ _id: row.employeeId, salonId }).lean(),
      Cabin.findOne({ _id: row.cabinId, salonId }).lean(),
    ]);
    if (!service) throw new BookingError('Servizio non trovato.', 404);
    if (!employee) throw new BookingError('Operatrice non trovata.', 404);
    if (!cabin) throw new BookingError('Cabina non trovata.', 404);

    const duration = row.durationMinutes ?? service.durationMinutes ?? null;
    if (!duration || duration <= 0) {
      throw new BookingError(
        `Il servizio "${service.name}" non ha una durata: impostala nella scheda servizi o indicala nel form.`
      );
    }

    if (service.requiredEmployeeType) {
      const type = await EmployeeType.findById(employee.typeId).lean();
      if (type && type.name !== service.requiredEmployeeType) {
        throw new BookingError(
          `Il servizio "${service.name}" richiede il tipo "${service.requiredEmployeeType}", ma ${employee.name} e' "${type.name}".`
        );
      }
    }

    const endMinutes = input.startMinutes + duration;
    if (endMinutes > 24 * 60) throw new BookingError('La prenotazione supera la mezzanotte.');

    prepared.push({
      service,
      employeeId: row.employeeId,
      cabinId: row.cabinId,
      endMinutes,
      price: row.price ?? effectiveServicePrice(service),
    });
  }

  // Conflitti anche tra le righe della stessa richiesta.
  const seenEmployees = new Set<string>();
  const seenCabins = new Set<string>();
  for (const p of prepared) {
    if (seenEmployees.has(p.employeeId)) {
      throw new BookingError('La stessa operatrice compare in più righe dello stesso appuntamento.');
    }
    if (seenCabins.has(p.cabinId)) {
      throw new BookingError('La stessa cabina compare in più righe dello stesso appuntamento.');
    }
    seenEmployees.add(p.employeeId);
    seenCabins.add(p.cabinId);
    await assertNoConflicts(salonId, input.date, input.startMinutes, p.endMinutes, p.employeeId, p.cabinId);
  }

  const groupId = prepared.length > 1 ? randomUUID() : null;
  const docs = prepared.map((p) => ({
    salonId,
    customerId: input.customerId,
    serviceId: p.service._id,
    employeeId: p.employeeId,
    cabinId: p.cabinId,
    date: input.date,
    startMinutes: input.startMinutes,
    endMinutes: p.endMinutes,
    price: p.price,
    serviceName: p.service.name,
    status: 'scheduled' as const,
    notes: input.notes ?? '',
    groupId,
  }));

  return Booking.insertMany(docs);
}

export interface UpdateBookingInput {
  status?: BookingStatus;
  notes?: string;
  date?: string;
  startMinutes?: number;
  endMinutes?: number;
  employeeId?: string;
  cabinId?: string;
  price?: number;
}

export async function updateBooking(salonId: string, bookingId: string, input: UpdateBookingInput) {
  await connectDB();

  const booking = await Booking.findOne({ _id: bookingId, salonId });
  if (!booking) throw new BookingError('Prenotazione non trovata.', 404);

  if (input.status && !BOOKING_STATUSES.includes(input.status)) {
    throw new BookingError('Stato non valido.');
  }

  const date = input.date ?? booking.date;
  const startMinutes = input.startMinutes ?? booking.startMinutes;
  const endMinutes = input.endMinutes ?? booking.endMinutes;
  const employeeId = input.employeeId ?? String(booking.employeeId);
  const cabinId = input.cabinId ?? String(booking.cabinId);
  const nextStatus = input.status ?? booking.status;

  if (!isValidDateKey(date)) throw new BookingError('Data non valida.');
  if (startMinutes >= endMinutes) throw new BookingError('Orario non valido.');

  const scheduleChanged =
    date !== booking.date ||
    startMinutes !== booking.startMinutes ||
    endMinutes !== booking.endMinutes ||
    employeeId !== String(booking.employeeId) ||
    cabinId !== String(booking.cabinId);

  if (scheduleChanged && ACTIVE_STATUSES.includes(nextStatus)) {
    await assertNoConflicts(salonId, date, startMinutes, endMinutes, employeeId, cabinId, bookingId);
  }

  booking.date = date;
  booking.startMinutes = startMinutes;
  booking.endMinutes = endMinutes;
  booking.employeeId = new Types.ObjectId(employeeId);
  booking.cabinId = new Types.ObjectId(cabinId);
  booking.status = nextStatus;
  if (input.notes !== undefined) booking.notes = input.notes;
  if (input.price !== undefined) booking.price = input.price;

  return booking.save();
}

export interface BookingsDayFilter {
  date: string;
}

/** Prenotazioni di un giorno, popolate, per il calendario. */
export async function getBookingsForDay(salonId: string, date: string) {
  await connectDB();
  return Booking.find({ salonId, date })
    .populate('customerId', 'name phone')
    .populate('employeeId', 'name color')
    .populate('cabinId', 'name')
    .sort({ startMinutes: 1 })
    .lean();
}

export interface HistoryFilter {
  customerId?: string;
  employeeId?: string;
  cabinId?: string;
  from?: string;
  to?: string;
}

export async function getBookingHistory(salonId: string, filter: HistoryFilter) {
  await connectDB();
  const query: Record<string, unknown> = { salonId };
  if (filter.customerId) query.customerId = filter.customerId;
  if (filter.employeeId) query.employeeId = filter.employeeId;
  if (filter.cabinId) query.cabinId = filter.cabinId;
  if (filter.from || filter.to) {
    query.date = {
      ...(filter.from ? { $gte: filter.from } : {}),
      ...(filter.to ? { $lte: filter.to } : {}),
    };
  }
  return Booking.find(query)
    .populate('customerId', 'name')
    .populate('employeeId', 'name color')
    .populate('cabinId', 'name')
    .sort({ date: -1, startMinutes: -1 })
    .limit(500)
    .lean();
}
