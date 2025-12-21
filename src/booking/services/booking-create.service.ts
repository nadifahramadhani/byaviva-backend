import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { CreateBookingDto } from '../dto/create-booking.dto';
import { Konsep } from '@prisma/client';

@Injectable()
export class BookingCreateService {
  constructor(private prisma: PrismaService) {}

  // --- HELPER: GENERATE BOOKING NUMBER ---
  private async generateBookingNumber(): Promise<string> {
    const prefix = 'SHTBVV';
    const now = new Date();

    // [FIX 1] Gunakan WIB untuk generate nomor agar sesuai hari lokal
    const wibOffset = 7 * 60 * 60 * 1000;
    const localDate = new Date(now.getTime() + wibOffset);

    // Format: YYMMDD
    const dateStr = localDate.toISOString().slice(2, 10).replace(/-/g, '');

    const todayPrefix = `${prefix}${dateStr}`;

    const lastBooking = await this.prisma.booking.findFirst({
      where: {
        bookingNumber: {
          startsWith: todayPrefix,
        },
      },
      orderBy: {
        bookingNumber: 'desc',
      },
    });

    let nextSequence = 1;

    if (lastBooking && lastBooking.bookingNumber) {
      const lastSequenceStr = lastBooking.bookingNumber.slice(-3);
      const lastSequenceNum = parseInt(lastSequenceStr);

      if (!isNaN(lastSequenceNum)) {
        nextSequence = lastSequenceNum + 1;
      }
    }

    const sequenceStr = nextSequence.toString().padStart(3, '0');

    return `${todayPrefix}${sequenceStr}`;
  }

  // --- CREATE BOOKING ---
  async create(userId: number, dto: CreateBookingDto) {
    // ---------------------------------------------------------
    // 1. LOGIKA PARSE TANGGAL YANG AMAN (FIX TIMEZONE WIB)
    // ---------------------------------------------------------
    const rawDate = new Date(dto.tanggalBooking);
    if (isNaN(rawDate.getTime())) {
      throw new BadRequestException('Format Tanggal Booking tidak valid');
    }

    // [FIX 2] Tambahkan 7 Jam (WIB) ke Raw Date sebelum ambil string tanggal
    // Ini memperbaiki bug dimana jam 17:00 UTC terbaca hari sebelumnya
    const wibOffset = 7 * 60 * 60 * 1000; // 7 Jam dalam milidetik
    const dateInWIB = new Date(rawDate.getTime() + wibOffset);

    // Ambil string YYYY-MM-DD dari tanggal yang sudah digeser ke WIB
    const dateOnlyStr = dateInWIB.toISOString().split('T')[0];

    // Gabungkan Tanggal WIB + Jam Input User
    const startDateTime = new Date(`${dateOnlyStr}T${dto.startTime}:00`);
    const endDateTime = new Date(`${dateOnlyStr}T${dto.endTime}:00`);

    if (startDateTime >= endDateTime) {
      throw new BadRequestException('Waktu selesai harus setelah waktu mulai');
    }

    // Kita gunakan rawDate asli untuk referensi tanggal_shoot di DB (tetap format ISO)
    const tanggalShoot = rawDate;

    // ---------------------------------------------------------
    // 2. CEK KETERSEDIAAN
    // ---------------------------------------------------------
    const existingSchedule = await this.prisma.bookingSchedule.findFirst({
      where: {
        // [FIX 3] Hapus filter 'tanggalBooking: tanggalShoot' disini
        // Cukup andalkan range waktu absolut (startDateTime s/d endDateTime)
        // yang sudah kita hitung dengan benar diatas.
        AND: [
          { startTime: { lte: endDateTime } }, // Jadwal lain mulai sebelum kita selesai
          { endTime: { gte: startDateTime } }, // Jadwal lain selesai setelah kita mulai
          { booking: { status: { not: 'canceled' } } },
        ],
      },
    });

    if (existingSchedule) {
      // Debugging: Cek di terminal server jadwal mana yang bentrok
      console.log('CONFLICT DETECTED WITH:', existingSchedule);
      throw new ConflictException(
        'Maaf, jadwal di jam tersebut sudah terisi. Silakan pilih jam lain.',
      );
    }

    // 3. AMBIL DATA LAYANAN
    const layanan = await this.prisma.layanan.findUnique({
      where: { id: dto.layananId },
    });
    if (!layanan) throw new NotFoundException('Layanan tidak ditemukan');
    if (!layanan.isActive) throw new BadRequestException('Layanan tidak aktif');

    // 4. AMBIL DATA KONSEP
    let konsep: Konsep | null = null;
    if (dto.konsepId) {
      konsep = await this.prisma.konsep.findUnique({
        where: { id: dto.konsepId },
      });
      if (!konsep) throw new NotFoundException('Konsep tidak ditemukan');
      if (!konsep.isActive) throw new BadRequestException('Konsep tidak aktif');
    }

    // 5. HITUNG KEUANGAN
    const hargaPaket = layanan.harga;
    const hargaKonsep = 0;
    const subtotal = hargaPaket + hargaKonsep;
    const discount = 0;
    const totalAmount = subtotal - discount;

    // 6. GENERATE NOMOR
    const fixBookingNumber = await this.generateBookingNumber();

    // 7. EKSEKUSI TRANSAKSI
    return await this.prisma.$transaction(async (tx) => {
      // A. Booking Header
      const newBooking = await tx.booking.create({
        data: {
          userId: userId,
          layananId: dto.layananId,
          konsepId: dto.konsepId,
          bookingNumber: fixBookingNumber,
          status: 'waiting_payment',
        },
      });

      // B. Booking Client
      await tx.bookingClient.create({
        data: {
          bookingId: newBooking.id,
          clientName: dto.clientName,
          clientPhone: dto.clientPhone,
          clientEmail: dto.clientEmail,
        },
      });

      // C. Pricing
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

      // D. Schedule
      await tx.bookingSchedule.create({
        data: {
          bookingId: newBooking.id,
          tanggalBooking: tanggalShoot, // Simpan referensi tanggal asli
          startTime: startDateTime,
          endTime: endDateTime,
        },
      });

      // E. Lokasi
      await tx.bookingLokasi.create({
        data: { bookingId: newBooking.id, lokasi: dto.lokasi },
      });

      // F. Diskusi
      if (dto.tanggalDiskusiAwal) {
        await tx.bookingDiskusi.create({
          data: {
            bookingId: newBooking.id,
            tanggalDiskusiAwal: new Date(dto.tanggalDiskusiAwal),
            // Uncomment jika ada field diskusi akhir
            tanggalDiskusiAkhir: dto.tanggalDiskusiAkhir
              ? new Date(dto.tanggalDiskusiAkhir)
              : null,
          },
        });
      }

      // H. BLOKIR KALENDER
      // 1. SHOOT
      await tx.kalender.create({
        data: {
          bookingId: newBooking.id,
          title: `SHOOT: ${dto.clientName}`,
          category: 'BOOKING', // Sesuaikan dengan Enum jika pakai enum
          tanggal: tanggalShoot,
          startTime: dto.startTime,
          endTime: dto.endTime,
          isBooked: true,
          deskripsi: `Lokasi: ${dto.lokasi}`,
        },
      });

      // 2. DISKUSI 1
      if (dto.tanggalDiskusiAwal) {
        await tx.kalender.create({
          data: {
            bookingId: newBooking.id,
            title: `DISKUSI 1: ${dto.clientName}`,
            category: 'DISKUSI',
            tanggal: new Date(dto.tanggalDiskusiAwal),
            startTime: '10:00',
            endTime: '12:00',
            isBooked: true,
            deskripsi: 'Jadwal Diskusi Awal / Technical Meeting',
          },
        });
      }

      // 3. DISKUSI 2
      if (dto.tanggalDiskusiAkhir) {
        await tx.kalender.create({
          data: {
            bookingId: newBooking.id,
            title: `DISKUSI 2: ${dto.clientName}`,
            category: 'DISKUSI',
            tanggal: new Date(dto.tanggalDiskusiAkhir),
            startTime: '10:00',
            endTime: '12:00',
            isBooked: true,
            deskripsi: 'Jadwal Diskusi Akhir / Final Check',
          },
        });
      }

      // I. Log Activity
      await tx.bookingLog.create({
        data: {
          bookingId: newBooking.id,
          newStatus: 'waiting_payment',
          catatan: `Booking dibuat. Kalender diupdate untuk Shoot & Diskusi.`,
        },
      });

      return await tx.booking.findUnique({
        where: { id: newBooking.id },
        include: {
          pricing: true,
          schedule: true,
          client: true,
        },
      });
    });
  }
}
