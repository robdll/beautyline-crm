import { notFound } from 'next/navigation';
import { Types } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Booking from '@/models/Booking';
import { getAuthUser } from '@/lib/auth';
import BookingDetailClient from './BookingDetailClient';

export const metadata = { title: 'Prenotazione' };
export const dynamic = 'force-dynamic';

export default async function PrenotazionePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthUser();
  if (!user) return null;

  const { id } = await params;
  if (!Types.ObjectId.isValid(id)) notFound();

  await connectDB();
  const booking = await Booking.findOne({ _id: id, salonId: user.salonId })
    .populate('customerId', 'name phone')
    .populate('employeeId', 'name color')
    .populate('cabinId', 'name')
    .lean();
  if (!booking) notFound();

  const customer = booking.customerId as unknown as { _id: unknown; name?: string; phone?: string } | null;
  const employee = booking.employeeId as unknown as { _id: unknown; name?: string } | null;
  const cabin = booking.cabinId as unknown as { name?: string } | null;

  const related = booking.groupId
    ? await Booking.find({ salonId: user.salonId, groupId: booking.groupId, _id: { $ne: booking._id } })
        .populate('employeeId', 'name')
        .lean()
    : [];

  return (
    <BookingDetailClient
      booking={{
        id: String(booking._id),
        date: booking.date,
        startMinutes: booking.startMinutes,
        endMinutes: booking.endMinutes,
        price: booking.price,
        serviceName: booking.serviceName,
        status: booking.status,
        notes: booking.notes,
        customerId: customer ? String(customer._id) : '',
        customerName: customer?.name ?? '?',
        customerPhone: customer?.phone ?? '',
        employeeId: employee ? String(employee._id) : '',
        employeeName: employee?.name ?? '?',
        cabinName: cabin?.name ?? '?',
        related: related.map((r) => {
          const relEmployee = r.employeeId as unknown as { name?: string } | null;
          return {
            id: String(r._id),
            serviceName: r.serviceName,
            employeeName: relEmployee?.name ?? '?',
          };
        }),
      }}
    />
  );
}
