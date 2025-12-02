import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { UserFromJwt } from '../../common/types/user-from-jwt';

@Injectable()
export class BookingReadService {
  constructor(private prisma: PrismaService) {}

  // --- GET ALL BOOKINGS (Admin) ---
  async findAll() {
    return this.prisma.booking.findMany({
      include: {
        layanan: true,
        client: true, // Include client info
        schedule: true,
        pembayaran: true,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  // --- GET MY BOOKINGS (User) ---
  async findMyBookings(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: {
        layanan: true,
        schedule: true,
        pembayaran: true,
        pricing: true, // User perlu lihat total harga
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  // --- GET DETAIL BOOKING ---
  async findOne(id: number, user: UserFromJwt) {
    // 1. Cari data booking beserta semua relasinya
    const booking = await this.prisma.booking.findUnique({
      where: { id },
      include: {
        // Data Utama
        layanan: true,
        konsep: true,

        // Data Detail (Relasi)
        client: true, // Info Tamu (Nama, HP)
        schedule: true, // Jadwal (Tanggal, Jam)
        pricing: true, // Rincian Harga
        lokasi: true, // Lokasi Shoot
        pembayaran: true, // Status Bayar (DP/Lunas)
        diskusi: true, // Diskusi (opsional)
        folder: true, // Folder GDrive hasil foto (jika ada)

        // Log History (biar user tau statusnya berubah kapan)
        logs: {
          orderBy: { createdAt: 'desc' },
          take: 10, // Ambil 10 log terakhir
        },
      },
    });

    // 2. Validasi Ketersediaan Data
    if (!booking) {
      throw new NotFoundException(`Booking dengan ID ${id} tidak ditemukan`);
    }

    // 3. VALIDASI HAK AKSES (SECURITY)
    // Jika User BUKAN Admin DAN User BUKAN Pemilik Booking -> Tolak
    const isAdmin = user.role === 'admin';
    const isOwner = booking.userId === user.id;

    if (!isAdmin && !isOwner) {
      throw new ForbiddenException(
        'Anda tidak memiliki izin untuk melihat detail booking ini.',
      );
    }

    return booking;
  }

  //RIWAYAT BOOKING
  // --- BAGIAN 1: STATISTIK (UNTUK GRAFIK & KARTU ATAS) ---
  async getDashboardStats() {
    // 1. Hitung Total Pendapatan (Sum dari tabel Pricing)
    const income = await this.prisma.bookingPricing.aggregate({
      _sum: { totalAmount: true },
      _avg: { totalAmount: true },
    });

    // 2. Hitung Status Booking (Untuk Pie Chart: Selesai vs Cancel vs Pending)
    const statusGroup = await this.prisma.booking.groupBy({
      by: ['status'],
      _count: { id: true },
    });

    // 3. Hitung Booking Per Layanan/Paket (Untuk Bar Chart)
    const packageGroup = await this.prisma.bookingPricing.groupBy({
      by: ['layananName'],
      _count: { bookingId: true },
    });

    return {
      totalPendapatan: income._sum.totalAmount || 0,
      rataRataPendapatan: Math.round(income._avg.totalAmount || 0),
      statusBreakdown: statusGroup, // Data untuk Pie Chart
      packageBreakdown: packageGroup, // Data untuk Bar Chart
    };
  }

  // --- BAGIAN 2: TABLE RIWAYAT (BAGIAN BAWAH) ---
  async getHistory(page: number = 1, limit: number = 10, search?: string) {
    const skip = (page - 1) * limit;

    // Filter pencarian (Search Bar)
    const whereCondition: any = {
      // Kita anggap "Riwayat" itu semua data, atau bisa difilter status tertentu
      status: { in: ['finished', 'cancelled'] },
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
