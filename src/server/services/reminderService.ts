import { connectDB } from '@/lib/mongodb';
import Booking from '@/models/Booking';
import Employee from '@/models/Employee';
import MessageLog from '@/models/MessageLog';
import Salon from '@/models/Salon';
import { dateKeyWithOffset, formatDateKey, minutesToTime } from '@/lib/dates';
import { isWhatsAppConfigured, sendWhatsAppTemplate } from '@/lib/whatsapp';

const CUSTOMER_TEMPLATE = process.env.WHATSAPP_TEMPLATE_CUSTOMER_REMINDER || 'promemoria_appuntamento';
const EMPLOYEE_TEMPLATE = process.env.WHATSAPP_TEMPLATE_EMPLOYEE_AGENDA || 'agenda_dipendente';

interface PopulatedCustomer {
  _id: unknown;
  name: string;
  phone?: string;
}

export interface ReminderRunResult {
  sent: number;
  skipped: number;
  failed: number;
  details: string[];
}

/**
 * Invio giornaliero:
 * - alle clienti: promemoria degli appuntamenti di DOMANI
 * - alle dipendenti: agenda di OGGI e di DOMANI
 * Idempotente per (tipo, telefono, data) via MessageLog.
 */
export async function runDailyReminders(): Promise<ReminderRunResult> {
  await connectDB();

  const result: ReminderRunResult = { sent: 0, skipped: 0, failed: 0, details: [] };

  if (!isWhatsAppConfigured()) {
    result.details.push('WhatsApp non configurato: nessun invio effettuato.');
    return result;
  }

  const today = dateKeyWithOffset(0);
  const tomorrow = dateKeyWithOffset(1);
  const salons = await Salon.find({}).lean();

  for (const salon of salons) {
    const salonId = String(salon._id);
    await sendCustomerReminders(salonId, tomorrow, result);
    await sendEmployeeAgendas(salonId, today, tomorrow, result);
  }

  return result;
}

async function trySend(params: {
  salonId: string;
  type: string;
  phone: string;
  name: string;
  idempotencyKey: string;
  templateName: string;
  bodyParams: string[];
  result: ReminderRunResult;
}) {
  const { salonId, type, phone, name, idempotencyKey, templateName, bodyParams, result } = params;

  const already = await MessageLog.findOne({ idempotencyKey, status: 'sent' }).lean();
  if (already) {
    result.skipped += 1;
    return;
  }

  const sendResult = await sendWhatsAppTemplate(phone, templateName, bodyParams);

  // upsert: un precedente tentativo fallito viene sovrascritto dal nuovo esito
  await MessageLog.findOneAndUpdate(
    { idempotencyKey },
    {
      salonId,
      type,
      recipientPhone: phone,
      recipientName: name,
      idempotencyKey,
      status: sendResult.ok ? 'sent' : 'failed',
      errorMessage: sendResult.error ?? '',
      sentAt: new Date(),
    },
    { upsert: true }
  );

  if (sendResult.ok) {
    result.sent += 1;
  } else {
    result.failed += 1;
    result.details.push(`Invio fallito a ${name} (${phone}): ${sendResult.error}`);
  }
}

async function sendCustomerReminders(salonId: string, tomorrow: string, result: ReminderRunResult) {
  const bookings = await Booking.find({ salonId, date: tomorrow, status: 'scheduled' })
    .populate('customerId', 'name phone')
    .sort({ startMinutes: 1 })
    .lean();

  const byCustomer = new Map<string, { customer: PopulatedCustomer; times: string[] }>();
  for (const b of bookings) {
    const customer = b.customerId as unknown as PopulatedCustomer | null;
    if (!customer?.phone) continue;
    const key = String(customer._id);
    const entry = byCustomer.get(key) ?? { customer, times: [] };
    entry.times.push(`${minutesToTime(b.startMinutes)} ${b.serviceName}`);
    byCustomer.set(key, entry);
  }

  for (const { customer, times } of byCustomer.values()) {
    await trySend({
      salonId,
      type: 'customer-reminder',
      phone: customer.phone!,
      name: customer.name,
      idempotencyKey: `customer-reminder:${customer.phone}:${tomorrow}`,
      templateName: CUSTOMER_TEMPLATE,
      // Template atteso: "Ciao {{1}}, ti ricordiamo i tuoi appuntamenti di domani {{2}}: {{3}}"
      bodyParams: [customer.name, formatDateKey(tomorrow), times.join(', ')],
      result,
    });
  }
}

async function sendEmployeeAgendas(
  salonId: string,
  today: string,
  tomorrow: string,
  result: ReminderRunResult
) {
  const employees = await Employee.find({ salonId, active: true }).lean();

  for (const employee of employees) {
    if (!employee.phone) continue;

    const bookings = await Booking.find({
      salonId,
      employeeId: employee._id,
      date: { $in: [today, tomorrow] },
      status: 'scheduled',
    })
      .populate('customerId', 'name')
      .sort({ date: 1, startMinutes: 1 })
      .lean();

    if (!bookings.length) continue;

    const format = (date: string) =>
      bookings
        .filter((b) => b.date === date)
        .map((b) => {
          const customer = b.customerId as unknown as PopulatedCustomer | null;
          return `${minutesToTime(b.startMinutes)} ${customer?.name ?? '?'} (${b.serviceName})`;
        })
        .join(', ') || 'nessun appuntamento';

    await trySend({
      salonId,
      type: 'employee-agenda',
      phone: employee.phone,
      name: employee.name,
      idempotencyKey: `employee-agenda:${employee.phone}:${today}`,
      templateName: EMPLOYEE_TEMPLATE,
      // Template atteso: "Ciao {{1}}, oggi: {{2}}. Domani: {{3}}"
      bodyParams: [employee.name, format(today), format(tomorrow)],
      result,
    });
  }
}
