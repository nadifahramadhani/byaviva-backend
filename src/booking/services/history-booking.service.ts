import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';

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
      _count: { bookingId: true },
      orderBy: {
        _count: { bookingId: 'desc' }, // Urutkan dari yang terlaris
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
  async getHistory(page: number = 1, limit: number = 10, search?: string) {
    const skip = (page - 1) * limit;

    // Filter pencarian (Search Bar)
    const whereCondition: any = {
      // Kita anggap "Riwayat" itu semua data, atau bisa difilter status tertentu
      status: { in: ['finished', 'cancelled'] }, // Uncomment jika mau filter status
    };

    if (search) {
      whereCondition.OR = [
        { bookingNumber: { contains: search, mode: 'insensitive' } },
        { client: { clientName: { contains: search, mode: 'insensitive' } } },
      ];
    }

    // Ambil Data + Relasi
    const data = await this.prisma.booking.findMany({
      where: whereCondition,
      skip: skip,
      take: Number(limit),
      orderBy: { createdAt: 'desc' }, // Yang terbaru di atas
      include: {
        client: true, // Untuk kolom Nama
        layanan: true, // Untuk kolom Paket
        konsep: true, // Untuk kolom Konsep
        pricing: true, // Untuk kolom Total Harga
        // bookingLog: true, // Untuk history status (opsional)
      },
    });

    // Hitung total data untuk Pagination (Halaman 1 dari 10)
    const totalData = await this.prisma.booking.count({
      where: whereCondition,
    });

    return {
      data,
      meta: {
        total: totalData,
        page,
        lastPage: Math.ceil(totalData / limit),
      },
    };
  }
}
