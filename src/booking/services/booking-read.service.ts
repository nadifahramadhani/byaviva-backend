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
        user: true,
        layanan: true,
        client: true, // Include client info
        schedule: true,
        pembayaran: true,
      },
      orderBy: { createdAt: 'desc' },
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
}
