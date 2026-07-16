import { Types } from 'mongoose';
import { connectDB } from '@/lib/mongodb';
import Booking from '@/models/Booking';
import ProductSale from '@/models/ProductSale';

export interface PeriodFilter {
  /** YYYY-MM-DD inclusi. */
  from?: string;
  to?: string;
}

function bookingPeriodMatch(salonId: string, period: PeriodFilter) {
  const match: Record<string, unknown> = {
    salonId: new Types.ObjectId(salonId),
    deletedAt: null,
    status: { $in: ['scheduled', 'completed'] },
  };
  if (period.from || period.to) {
    match.date = {
      ...(period.from ? { $gte: period.from } : {}),
      ...(period.to ? { $lte: period.to } : {}),
    };
  }
  return match;
}

function salePeriodMatch(salonId: string, period: PeriodFilter) {
  const match: Record<string, unknown> = {
    salonId: new Types.ObjectId(salonId),
    deletedAt: null,
  };
  if (period.from || period.to) {
    match.soldAt = {
      ...(period.from ? { $gte: new Date(`${period.from}T00:00:00Z`) } : {}),
      ...(period.to ? { $lte: new Date(`${period.to}T23:59:59Z`) } : {}),
    };
  }
  return match;
}

export interface ProductStatsRow {
  productId: string;
  productName: string;
  totalQuantity: number;
  totalRevenue: number;
  salesCount: number;
  /** Giorni medi tra una vendita e la successiva dello stesso prodotto. */
  avgDaysBetweenSales: number | null;
  lastSoldAt: string | null;
}

export async function getProductStats(salonId: string, period: PeriodFilter): Promise<ProductStatsRow[]> {
  await connectDB();
  const rows = await ProductSale.aggregate([
    { $match: salePeriodMatch(salonId, period) },
    { $sort: { soldAt: 1 } },
    {
      $group: {
        _id: '$productId',
        productName: { $last: '$productName' },
        totalQuantity: { $sum: '$quantity' },
        totalRevenue: { $sum: { $multiply: ['$quantity', '$unitPrice'] } },
        salesCount: { $sum: 1 },
        firstSoldAt: { $first: '$soldAt' },
        lastSoldAt: { $last: '$soldAt' },
      },
    },
    { $sort: { totalQuantity: -1 } },
  ]);

  return rows.map((r) => {
    const spanMs = new Date(r.lastSoldAt).getTime() - new Date(r.firstSoldAt).getTime();
    const avgDaysBetweenSales =
      r.salesCount > 1 ? spanMs / (r.salesCount - 1) / (24 * 60 * 60 * 1000) : null;
    return {
      productId: String(r._id),
      productName: r.productName,
      totalQuantity: r.totalQuantity,
      totalRevenue: r.totalRevenue,
      salesCount: r.salesCount,
      avgDaysBetweenSales,
      lastSoldAt: r.lastSoldAt ? new Date(r.lastSoldAt).toISOString() : null,
    };
  });
}

export interface CustomerStatsRow {
  customerId: string;
  customerName: string;
  bookingsCount: number;
  /** Costo medio per prenotazione (ogni operatrice = una prenotazione). */
  avgPricePerBooking: number;
  totalSpent: number;
  /** Giorni medi tra un appuntamento (data distinta) e il successivo. */
  avgDaysBetweenVisits: number | null;
  lastVisit: string | null;
}

export async function getCustomerStats(salonId: string, period: PeriodFilter): Promise<CustomerStatsRow[]> {
  await connectDB();
  const rows = await Booking.aggregate([
    { $match: bookingPeriodMatch(salonId, period) },
    { $sort: { date: 1 } },
    {
      $group: {
        _id: '$customerId',
        bookingsCount: { $sum: 1 },
        totalSpent: { $sum: '$price' },
        distinctDates: { $addToSet: '$date' },
        lastVisit: { $last: '$date' },
      },
    },
    {
      $lookup: {
        from: 'customers',
        localField: '_id',
        foreignField: '_id',
        as: 'customer',
      },
    },
    { $unwind: { path: '$customer', preserveNullAndEmptyArrays: true } },
    { $sort: { bookingsCount: -1 } },
  ]);

  return rows.map((r) => {
    const dates: string[] = [...r.distinctDates].sort();
    let avgDaysBetweenVisits: number | null = null;
    if (dates.length > 1) {
      const spanMs =
        new Date(`${dates[dates.length - 1]}T00:00:00Z`).getTime() -
        new Date(`${dates[0]}T00:00:00Z`).getTime();
      avgDaysBetweenVisits = spanMs / (dates.length - 1) / (24 * 60 * 60 * 1000);
    }
    return {
      customerId: String(r._id),
      customerName: r.customer?.name ?? 'Cliente eliminato',
      bookingsCount: r.bookingsCount,
      avgPricePerBooking: r.bookingsCount ? r.totalSpent / r.bookingsCount : 0,
      totalSpent: r.totalSpent,
      avgDaysBetweenVisits,
      lastVisit: r.lastVisit ?? null,
    };
  });
}

export interface EmployeeStatsRow {
  employeeId: string;
  employeeName: string;
  servicesCount: number;
  servicesTotal: number;
  servicesAvg: number;
  productSalesCount: number;
  productSalesTotal: number;
  /** Valore medio di prodotti venduti per servizio erogato. */
  avgProductSalePerService: number;
}

export async function getEmployeeStats(salonId: string, period: PeriodFilter): Promise<EmployeeStatsRow[]> {
  await connectDB();

  const [serviceRows, saleRows, employees] = await Promise.all([
    Booking.aggregate([
      { $match: bookingPeriodMatch(salonId, period) },
      {
        $group: {
          _id: '$employeeId',
          servicesCount: { $sum: 1 },
          servicesTotal: { $sum: '$price' },
        },
      },
    ]),
    ProductSale.aggregate([
      { $match: { ...salePeriodMatch(salonId, period), employeeId: { $ne: null } } },
      {
        $group: {
          _id: '$employeeId',
          productSalesCount: { $sum: '$quantity' },
          productSalesTotal: { $sum: { $multiply: ['$quantity', '$unitPrice'] } },
        },
      },
    ]),
    (await import('@/models/Employee')).default.find({ salonId }).lean(),
  ]);

  const salesByEmployee = new Map(saleRows.map((r) => [String(r._id), r]));
  const servicesByEmployee = new Map(serviceRows.map((r) => [String(r._id), r]));

  return employees
    .map((e) => {
      const s = servicesByEmployee.get(String(e._id));
      const p = salesByEmployee.get(String(e._id));
      const servicesCount = s?.servicesCount ?? 0;
      const servicesTotal = s?.servicesTotal ?? 0;
      const productSalesTotal = p?.productSalesTotal ?? 0;
      return {
        employeeId: String(e._id),
        employeeName: e.name,
        servicesCount,
        servicesTotal,
        servicesAvg: servicesCount ? servicesTotal / servicesCount : 0,
        productSalesCount: p?.productSalesCount ?? 0,
        productSalesTotal,
        avgProductSalePerService: servicesCount ? productSalesTotal / servicesCount : 0,
      };
    })
    .sort((a, b) => b.servicesTotal - a.servicesTotal);
}
