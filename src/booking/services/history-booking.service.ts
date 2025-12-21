import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { UserFromJwt } from 'src/common/types/user-from-jwt';
import { BookingStatus, Prisma } from '@prisma/client';

@Injectable()
export class HistoryBookingService {
  constructor(private prisma: PrismaService) {}

  // --- A. DATA SUMMARY CARDS ---
  async getSummaryCards() {
    const income = await this.prisma.bookingPricing.aggregate({
      _sum: { totalAmount: true },
      _avg: { totalAmount: true },
    });

    const totalBooking = await this.prisma.booking.count();

    return {
      totalPendapatan: income._sum.totalAmount || 0,
      rataRataPendapatan: Math.round(income._avg.totalAmount || 0),
      totalBooking: totalBooking,
    };
  }

  // --- B. DATA CHART STATUS (Pie Chart) ---
  async getChartStatus() {
    return await this.prisma.booking.groupBy({
      by: ['status'],
      _count: { id: true },
    });
  }

  // --- C. DATA CHART PAKET (Bar Chart) ---
  async getChartPackages() {
    return await this.prisma.bookingPricing.groupBy({
      by: ['layananName'],
      _count: { id: true },
      orderBy: {
        _count: { id: 'desc' }, // Urutkan dari yang terlaris
      },
    });
  }

  // --- D. DATA INCOME BULANAN (Complex Query) ---
  async getChartIncome(year: number) {
    // Note: Prisma belum support GroupBy Month secara native dengan mudah.
    // Cara termudah & aman: Pakai raw query atau JS processing.
    // Ini contoh simple pake JS processing (Fetch setahun, lalu grouping di server)

    const startOfYear = new Date(`${year}-01-01`);
    const endOfYear = new Date(`${year}-12-31`);

    const transactions = await this.prisma.booking.findMany({
      where: {
        createdAt: { gte: startOfYear, lte: endOfYear },
      },
      include: { pricing: true },
    });

    // Grouping by Month (0-11)
    const monthlyIncome = new Array(12).fill(0);

    transactions.forEach((t) => {
      const month = t.createdAt.getMonth(); // 0 = Jan, 1 = Feb
      monthlyIncome[month] += t.pricing?.totalAmount || 0;
    });

    return {
      year,
      data: monthlyIncome, // Output: [5jt, 10jt, 2jt, ...] sesuai bulan
    };
  }

  // --- BAGIAN 2: TABLE RIWAYAT (BAGIAN BAWAH) ---
  async getHistory(
    page: number = 1,
    limit: number = 10,
    search?: string,
    user?: UserFromJwt,
  ) {
    const skip = (page - 1) * limit;

    // 1. Tentukan Status "Riwayat"
    const historyStatuses = [
      BookingStatus.completed,
      BookingStatus.canceled,
      BookingStatus.rejected,
    ];

    // 2. Filter Dasar (Status)
    const whereCondition: any = {
      status: { in: historyStatuses },
    };

    // 3. Hak Akses (User vs Admin)
    // Jika User biasa -> Filter punya dia sendiri
    if (user && user.role !== 'admin') {
      whereCondition.userId = user.id;
    }

    // 4. Logic Search
    if (search) {
      whereCondition.AND = {
        OR: [
          { bookingNumber: { contains: search, mode: 'insensitive' } },
          { client: { clientName: { contains: search, mode: 'insensitive' } } },
        ],
      };
    }

    // 5. Eksekusi Query
    const [data, total] = await Promise.all([
      this.prisma.booking.findMany({
        where: whereCondition,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          client: true,
          layanan: true,
          konsep: true,
          pricing: true,
          schedule: true,
          folder: true,
        },
      }),
      this.prisma.booking.count({ where: whereCondition }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        lastPage: Math.ceil(total / limit),
      },
    };
  }
}
