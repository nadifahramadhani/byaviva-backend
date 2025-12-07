import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { BookingStatus, PaymentStatus, PaymentType } from '@prisma/client';

@Injectable()
export class PaymentService {
  private readonly DP_PERCENTAGE = 0.5;

  constructor(private prisma: PrismaService) {}

  // =================================================================
  // 1. PUBLIC METHODS
  // =================================================================

  // ... (createDPByUser TETAP SAMA) ...
  async createDPByUser(
    bookingId: number,
    buktiBayarUrl: string,
    userId: number,
  ) {
    const booking = await this.validateBookingAndPricing(bookingId);

    if (booking.userId !== userId)
      throw new BadRequestException('Anda tidak berhak membayar booking ini');
    if (booking.status !== BookingStatus.waiting_payment) {
      throw new BadRequestException(
        'Booking ini tidak dalam status menunggu pembayaran DP',
      );
    }

    const existingDP = await this.prisma.pembayaran.findFirst({
      where: {
        bookingId: bookingId,
        tipe: PaymentType.DP,
        status: {
          in: [PaymentStatus.waiting_confirmation, PaymentStatus.paid],
        },
      },
    });

    if (existingDP) {
      if (existingDP.status === PaymentStatus.paid) {
        throw new BadRequestException(
          'DP sudah LUNAS. Tidak perlu upload lagi.',
        );
      }
      if (existingDP.status === PaymentStatus.waiting_confirmation) {
        throw new BadRequestException(
          'Bukti DP Anda sedang diverifikasi Admin.',
        );
      }
    }

    const { dpAmount } = this.calculateBookingFinancials(booking);

    return this.prisma.pembayaran.create({
      data: {
        bookingId,
        tipe: PaymentType.DP,
        jumlah: dpAmount,
        buktiBayarUrl,
        status: PaymentStatus.waiting_confirmation,
      },
    });
  }

  // ... (createPelunasanByAdmin TETAP SAMA) ...
  async createPelunasanByAdmin(
    bookingId: number,
    buktiBayarUrl: string | null,
  ) {
    const booking = await this.validateBookingAndPricing(bookingId, true);
    const { remainingAmount } = this.calculateBookingFinancials(booking);

    if (remainingAmount <= 0) {
      throw new BadRequestException('Booking ini sudah LUNAS sepenuhnya.');
    }

    return this.prisma.$transaction(async (tx) => {
      const newPayment = await tx.pembayaran.create({
        data: {
          bookingId,
          tipe: PaymentType.PELUNASAN,
          jumlah: remainingAmount,
          buktiBayarUrl,
          status: PaymentStatus.paid,
          paidAt: new Date(),
        },
      });

      // Update Booking jadi PAID
      await this.updateBookingStatus(tx, booking, BookingStatus.paid);

      // Cek Folder (Siapa tau loncat status langsung lunas, folder harus tetap ada)
      await this.ensureFolderExists(tx, booking.id, booking);

      await this.createBookingLog(
        tx,
        booking,
        BookingStatus.paid,
        buktiBayarUrl
          ? 'Pelunasan diupload Admin (Bukti Terlampir)'
          : 'Pelunasan Cash diterima Admin',
      );

      return newPayment;
    });
  }

  // 👇 [BAGIAN PENTING YANG DIUBAH]
  async verifyPayment(paymentId: number, dto: VerifyPaymentDto) {
    // 1. Ambil data pembayaran BESERTA Booking & Client (Penting untuk nama folder)
    const payment = await this.prisma.pembayaran.findUnique({
      where: { id: paymentId },
      include: {
        booking: {
          include: { client: true }, // Load client agar nama folder benar
        },
      },
    });

    if (!payment)
      throw new NotFoundException('Data pembayaran tidak ditemukan');

    return this.prisma.$transaction(async (tx) => {
      // 2. Update Status Pembayaran
      const updatedPayment = await tx.pembayaran.update({
        where: { id: paymentId },
        data: {
          status: dto.status,
          paidAt: dto.status === PaymentStatus.paid ? new Date() : null,
        },
      });

      // 3. Update Status Booking (Hanya jika PAID)
      if (dto.status === PaymentStatus.paid) {
        const newBookingStatus = this.determineNewStatus(payment.tipe);

        if (newBookingStatus) {
          // Update Status di Database
          await this.updateBookingStatus(tx, payment.booking, newBookingStatus);

          // 🔥 LOGIKA OTOMATIS BUAT FOLDER DIPANGGIL DISINI 🔥
          if (newBookingStatus === BookingStatus.dp_paid) {
            await this.ensureFolderExists(
              tx,
              payment.bookingId,
              payment.booking,
            );
          }

          // Catat Log
          await this.createBookingLog(
            tx,
            payment.booking,
            newBookingStatus,
            `Pembayaran ${payment.tipe} diverifikasi Admin.`,
          );
        }
      }

      return updatedPayment;
    });
  }

  // ... (getPaymentDetails & findByBooking TETAP SAMA) ...
  async getPaymentDetails(bookingId: number) {
    const booking = await this.validateBookingAndPricing(bookingId, true);
    const { totalAmount, dpAmount, remainingAmount } =
      this.calculateBookingFinancials(booking);

    const deadline = new Date(booking.createdAt);
    deadline.setDate(deadline.getDate() + 1);

    return {
      bookingId: booking.id,
      bookingNumber: booking.bookingNumber,
      status: booking.status,
      details: {
        totalTagihan: totalAmount,
        dpHarusDibayar: dpAmount,
        sisaPelunasan: remainingAmount,
        deadlinePembayaran: deadline,
      },
      bankInfo: {
        bankName: 'Bank Mandiri',
        accountNumber: '2345 7890 6511',
        accountName: 'Nadifah Ramadhani',
      },
    };
  }

  async findByBooking(bookingId: number) {
    return this.prisma.pembayaran.findMany({
      where: { bookingId },
      orderBy: { createdAt: 'desc' },
    });
  }

  // =================================================================
  // 2. PRIVATE HELPER METHODS
  // =================================================================

  // 👇 [HELPER BARU] Logika Pembuatan Folder (Sama dengan BookingUpdateService)
  private async ensureFolderExists(
    tx: any,
    bookingId: number,
    bookingData: any,
  ) {
    // 1. Cek Root Folder
    const existingFolder = await tx.folder.findUnique({
      where: { bookingId: bookingId },
    });

    if (!existingFolder) {
      // A. Buat Folder UTAMA (Root)
      const clientName = bookingData.client?.clientName ?? 'Client';
      const rootFolderName = `${bookingData.bookingNumber} - ${clientName}`;
      const rootPath = `https://drive.google.com/drive/folders/ROOT-${bookingData.bookingNumber}`; // Link Folder Induk

      const rootFolder = await tx.folder.create({
        data: {
          bookingId: bookingId, // Link ke Booking
          nama: rootFolderName,
          path: rootPath,
        },
      });

      // B. Buat Sub-Folder Standar (Otomatis)
      // Misalnya kita mau ada folder: "Mentahan" dan "Edited"
      const subFolders = [
        { name: '01 - Mentahan (RAW)', suffix: 'RAW' },
        { name: '02 - Edited (Final)', suffix: 'FINAL' },
        { name: '03 - Web Size', suffix: 'WEB' },
      ];

      for (const sub of subFolders) {
        await tx.folder.create({
          data: {
            bookingId: null, // Subfolder tidak perlu direct link ke booking (opsional)
            parentId: rootFolder.id, // 🔥 INI KUNCINYA (Masuk ke dalam Root)
            nama: sub.name,
            path: `${rootPath}/${sub.suffix}`, // Simulasi path GDrive subfolder
          },
        });
      }

      // Catat Log
      await tx.bookingLog.create({
        data: {
          bookingId: bookingId,
          oldStatus: bookingData.status,
          newStatus: BookingStatus.dp_paid,
          catatan: `System: Struktur Folder (Root + Subfolders) berhasil dibuat.`,
        },
      });
    }
  }

  private async validateBookingAndPricing(
    bookingId: number,
    includePayments = false,
  ) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        pricing: true,
        user: { select: { name: true, email: true } },
        client: true, // Pastikan client ke-load juga disini untuk pelunasan
        pembayaran: includePayments
          ? { where: { status: PaymentStatus.paid } }
          : false,
      },
    });

    if (!booking) throw new NotFoundException('Booking tidak ditemukan');
    if (!booking.pricing)
      throw new BadRequestException('Data harga booking tidak ditemukan');

    return booking;
  }

  private calculateBookingFinancials(booking: any) {
    const totalAmount = booking.pricing.totalAmount;
    const dpAmount = totalAmount * this.DP_PERCENTAGE;

    let paidAmount = 0;
    if (booking.pembayaran && Array.isArray(booking.pembayaran)) {
      paidAmount = booking.pembayaran.reduce((sum, p) => sum + p.jumlah, 0);
    }

    const remainingAmount = totalAmount - paidAmount;

    return { totalAmount, dpAmount, paidAmount, remainingAmount };
  }

  private determineNewStatus(tipe: PaymentType): BookingStatus | null {
    if (tipe === PaymentType.DP) return BookingStatus.dp_paid;
    if (tipe === PaymentType.PELUNASAN) return BookingStatus.paid;
    return null;
  }

  private async updateBookingStatus(
    tx: any,
    booking: any,
    newStatus: BookingStatus,
  ) {
    return tx.booking.update({
      where: { id: booking.id },
      data: { status: newStatus },
    });
  }

  private async createBookingLog(
    tx: any,
    booking: any,
    newStatus: BookingStatus,
    catatan: string,
  ) {
    return tx.bookingLog.create({
      data: {
        bookingId: booking.id,
        oldStatus: booking.status,
        newStatus: newStatus,
        catatan: catatan,
      },
    });
  }
}
