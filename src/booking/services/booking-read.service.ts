import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { UserFromJwt } from '../../common/types/user-from-jwt';
import { BookingStatus } from '@prisma/client';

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
        lokasi: true,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  // --- GET UPCOMING BOOKINGS (Admin - Tab "Upcoming") ---
  // Menampilkan booking dalam rentang 7 hari ke depan
  async findUpcoming() {
    const today = new Date();
    // Set jam ke 00:00:00 agar booking hari ini tetap terambil walau jamnya sudah lewat
    today.setHours(0, 0, 0, 0);

    const nextWeek = new Date();
    // Tambah 7 hari ke depan
    nextWeek.setDate(today.getDate() + 7);
    nextWeek.setHours(23, 59, 59, 999);

    return this.prisma.booking.findMany({
      where: {
        schedule: {
          // Asumsi nama kolom tanggal di tabel Schedule adalah 'tanggalBooking'
          tanggalBooking: {
            gte: today, // Lebih besar atau sama dengan hari ini
            lte: nextWeek, // Lebih kecil atau sama dengan 7 hari lagi
          },
        },
        // // Opsional: Filter status (misal hanya yang confirm/pending, bukan cancel)
        // status: { not: 'cancelled' },
      },
      include: {
        layanan: true,
        client: true,
        schedule: true,
        pembayaran: true,
        konsep: true,
        lokasi: true, // Admin butuh lihat konsep buat persiapan
      },
      orderBy: {
        schedule: {
          tanggalBooking: 'asc', // PENTING: Urutkan dari tanggal shooting TERDEKAT (bukan createdAt)
        },
      },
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
