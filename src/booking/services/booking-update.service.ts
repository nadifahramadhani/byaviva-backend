import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma.service';
import { UpdateStatusDto } from '../dto/update-status.dto';
import { BookingStatus } from '@prisma/client';

@Injectable()
export class BookingUpdateService {
  constructor(private prisma: PrismaService) {}

  // --- ATURAN PERPINDAHAN STATUS (WORKFLOW) ---
  private readonly allowedTransitions: Record<BookingStatus, BookingStatus[]> =
    {
      // 1. Waiting Payment (Awal)
      [BookingStatus.waiting_payment]: [
        BookingStatus.dp_paid,
        BookingStatus.canceled,
        BookingStatus.rejected,
      ],

      // 2. DP Paid
      [BookingStatus.dp_paid]: [
        BookingStatus.in_progress,
        BookingStatus.paid,
        BookingStatus.canceled,
      ],

      // 3. In Progress
      [BookingStatus.in_progress]: [
        BookingStatus.waiting_final, // Transisi ke waiting_final
        BookingStatus.paid,
        BookingStatus.canceled,
      ],

      // 👇 4. [FIX] TAMBAHKAN INI AGAR ERROR HILANG
      [BookingStatus.waiting_final]: [
        BookingStatus.paid,
        BookingStatus.canceled,
      ],

      // 5. Paid
      [BookingStatus.paid]: [
        BookingStatus.completed,
        BookingStatus.in_progress,
        BookingStatus.canceled,
      ],

      // Status Final (Harus ada meski array kosong)
      [BookingStatus.completed]: [],
      [BookingStatus.canceled]: [],
      [BookingStatus.rejected]: [],
    };

  // ... (Method create, dll tetap sama) ...

  // --- UPDATE STATUS FUNCTION ---
  async updateStatus(
    bookingId: number,
    dto: UpdateStatusDto,
    adminName: string,
  ) {
    // 1. Cari Booking
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { client: true },
    });

    if (!booking) throw new NotFoundException('Booking tidak ditemukan');

    const currentStatus = booking.status;
    const newStatus = dto.status;

    // 2. Cek Status Sama
    if (currentStatus === newStatus) {
      throw new BadRequestException(
        `Status booking sudah dalam keadaan ${currentStatus}`,
      );
    }

    // 3. VALIDASI ALUR (State Machine Check)
    const allowedNext = this.allowedTransitions[currentStatus];

    if (!allowedNext.includes(newStatus)) {
      throw new BadRequestException(
        `Gagal update status! Booking status '${currentStatus}' HANYA BOLEH berubah menjadi: [ ${allowedNext.join(', ') || 'FINAL'} ]. Anda mencoba mengubah ke: '${newStatus}'.`,
      );
    }

    // 4. Eksekusi Update & Log
    return await this.prisma.$transaction(async (tx) => {
      const updatedBooking = await tx.booking.update({
        where: { id: bookingId },
        data: { status: newStatus },
      });

      // B. [BARU] LOGIKA OTOMATIS BUAT FOLDER
      // Trigger: Status berubah jadi 'dp_paid' (Pembayaran diterima)
      if (newStatus === BookingStatus.dp_paid) {
        // Cek dulu apakah folder sudah pernah dibuat (supaya tidak duplikat)
        const existingFolder = await tx.folder.findUnique({
          where: { bookingId: bookingId },
        });

        if (!existingFolder) {
          // Format Nama Folder: "NO_BOOKING - NAMA_CLIENT"
          const folderName = `${booking.bookingNumber} - ${booking.client?.clientName ?? 'client'}`;

          // Dummy Path dulu (Nanti diganti Google Drive Link)
          const dummyPath = `https://drive.google.com/drive/folders/AUTO-${booking.bookingNumber}`;

          // Simpan ke Tabel Folder
          await tx.folder.create({
            data: {
              bookingId: bookingId,
              nama: folderName,
              path: dummyPath,
            },
          });

          // Log Khusus Sistem
          await tx.bookingLog.create({
            data: {
              bookingId: bookingId,
              oldStatus: currentStatus,
              newStatus: newStatus, // Tetap catat status flow
              catatan: `System: Folder penyimpanan otomatis dibuat (${folderName})`,
            },
          });
        }
      }

      await tx.bookingLog.create({
        data: {
          bookingId: bookingId,
          oldStatus: currentStatus,
          newStatus: newStatus,
          catatan:
            dto.catatan ||
            `Sudah Melakukan Pembayaran pada ${new Date().toLocaleString(
              'id-ID',
              {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              },
            )}`,
        },
      });

      return updatedBooking;
    });
  }
}
