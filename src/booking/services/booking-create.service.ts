import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service'; // Pastikan path ini benar
import { CreateBookingDto } from '../dto/create-booking.dto';
import { Konsep } from '@prisma/client';

@Injectable()
export class BookingCreateService {
  constructor(private prisma: PrismaService) {}

  // --- HELPER: GENERATE BOOKING NUMBER (TETAP SAMA) ---
  private async generateBookingNumber(): Promise<string> {
    const prefix = 'SHTBVV';
    const now = new Date();
    const dateStr = now.toISOString().slice(2, 10).replace(/-/g, ''); // YYMMDD

    const startOfDay = new Date(now.setHours(0, 0, 0, 0));
    const endOfDay = new Date(now.setHours(23, 59, 59, 999));

    const countToday = await this.prisma.booking.count({
      where: {
        createdAt: {
          gte: startOfDay,
          lte: endOfDay,
        },
      },
    });

    const nextSequence = countToday + 1;
    const sequenceStr = nextSequence.toString().padStart(3, '0');

    return `${prefix}${dateStr}${sequenceStr}`;
  }

  // --- CREATE BOOKING (LOGIC UTAMA - DISESUAIKAN) ---
  async create(userId: number, dto: CreateBookingDto) {
    const tanggalShoot = new Date(dto.tanggalBooking);

    // 1. PARSE WAKTU (Gabungkan Tanggal + Jam)
    // Asumsi DTO mengirim "10:00" dan "12:00"
    const startDateTime = new Date(`${dto.tanggalBooking}T${dto.startTime}:00`);
    const endDateTime = new Date(`${dto.tanggalBooking}T${dto.endTime}:00`);

    // 2. CEK KETERSEDIAAN KALENDER (VALIDASI JADWAL)
    const existingSchedule = await this.prisma.bookingSchedule.findFirst({
      where: {
        tanggalBooking: tanggalShoot,
        // Cek bentrok jam: (StartA < EndB) && (EndA > StartB)
        startTime: { lte: endDateTime },
        endTime: { gte: startDateTime },
      },
    });

    if (existingSchedule) {
      throw new ConflictException(
        'Maaf, jadwal sudah terisi. Silakan pilih jadwal lain.',
      );
    }

    // 3. AMBIL DATA LAYANAN (MASTER DATA)
    const layanan = await this.prisma.layanan.findUnique({
      where: { id: dto.layananId },
    });
    if (!layanan) throw new NotFoundException('Layanan tidak ditemukan');
    if (!layanan.isActive)
      throw new BadRequestException('Layanan ini sudah tidak aktif');

    // 4. AMBIL DATA KONSEP (MASTER DATA - OPSIONAL)
    let konsep: Konsep | null = null;
    if (dto.konsepId) {
      konsep = await this.prisma.konsep.findUnique({
        where: { id: dto.konsepId },
      });
      if (!konsep) throw new NotFoundException('Konsep tidak ditemukan');
      if (!konsep.isActive)
        throw new BadRequestException('Konsep ini sudah tidak aktif');
    }

    // 5. HITUNG KEUANGAN (SNAPSHOT HARGA)
    const hargaPaket = layanan.harga;
    const hargaKonsep = konsep ? konsep.harga : 0;
    const subtotal = hargaPaket + hargaKonsep;
    const discount = 0; // Logic diskon manual/voucher bisa disini
    const totalAmount = subtotal - discount;
    const dpAmount = totalAmount * 0.5; // Nominal DP default

    // Generate Nomor Booking
    const bookingNumber = await this.generateBookingNumber();

    // 6. EKSEKUSI DATABASE DENGAN TRANSACTION
    return await this.prisma.$transaction(async (tx) => {
      // A. Simpan Booking Utama
      const newBooking = await tx.booking.create({
        data: {
          userId: userId,
          layananId: dto.layananId,
          konsepId: dto.konsepId,
          bookingNumber: bookingNumber,
          status: 'waiting_payment',
        },
      });

      // B. [BARU] Simpan Info Client (Tamu)
      // Sesuai schema BookingClient
      await tx.bookingClient.create({
        data: {
          bookingId: newBooking.id,
          clientName: dto.clientName,
          clientPhone: dto.clientPhone,
          clientEmail: dto.clientEmail,
        },
      });

      // C. Simpan Pricing (Snapshot Harga)
      await tx.bookingPricing.create({
        data: {
          bookingId: newBooking.id,
          layananName: layanan.nama,
          layananPrice: hargaPaket,
          konsepName: konsep ? konsep.judul : null,
          konsepPrice: hargaKonsep,
          subtotal: subtotal,
          discount: discount,
          totalAmount: totalAmount,
        },
      });

      // D. Simpan Schedule (Jadwal)
      await tx.bookingSchedule.create({
        data: {
          bookingId: newBooking.id,
          tanggalBooking: tanggalShoot,
          startTime: startDateTime,
          endTime: endDateTime,
        },
      });

      // E. Simpan Lokasi
      await tx.bookingLokasi.create({
        data: {
          bookingId: newBooking.id,
          lokasi: dto.lokasi,
        },
      });

      // F. Simpan Diskusi (Jika ada)
      if (dto.tanggalDiskusiAwal) {
        await tx.bookingDiskusi.create({
          data: {
            bookingId: newBooking.id,
            tanggalDiskusiAwal: new Date(dto.tanggalDiskusiAwal),
          },
        });
      }

      // G. [BARU] Inisiasi Pembayaran DP
      // Langsung buat tagihan DP agar user bisa bayar
      await tx.pembayaran.create({
        data: {
          bookingId: newBooking.id,
          tipe: 'DP',
          jumlah: dpAmount,
          status: 'pending',
        },
      });

      // H. Update/Blokir Kalender Global (Opsional tapi recommended)
      // Ini untuk tampilan kalender "sibuk" tanpa perlu query detail booking
      await tx.kalender.create({
        data: {
          bookingId: newBooking.id,
          title: `Booked: ${dto.clientName}`,
          category: 'BOOKING',
          tanggal: tanggalShoot,
          startTime: dto.startTime,
          endTime: dto.endTime,
          isBooked: true,
          deskripsi: `Lokasi: ${dto.lokasi}, dengan konsep : ${konsep ? konsep.judul : 'Tanpa Konsep'}`,
        },
      });

      // I. Catat Log History
      await tx.bookingLog.create({
        data: {
          bookingId: newBooking.id,
          newStatus: 'waiting_payment',
          catatan: 'Booking created via Web',
        },
      });

      // Return data lengkap agar frontend bisa langsung tampilkan page Success/Invoice
      return await tx.booking.findUnique({
        where: { id: newBooking.id },
        include: {
          pricing: true,
          schedule: true,
          pembayaran: true,
          client: true, // Return data client juga
        },
      });
    });
  }
}
