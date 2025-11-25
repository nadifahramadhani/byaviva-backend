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
  private readonly DP_PERCENTAGE = 0.5; // Konfigurasi persentase DP di satu tempat

  constructor(private prisma: PrismaService) {}

  // =================================================================
  // 1. PUBLIC METHODS (Core Features)
  // =================================================================

  // User Upload DP
  async createDPByUser(
    bookingId: number,
    buktiBayarUrl: string,
    userId: number,
  ) {
    // Reuse Helper: Validasi data booking
    const booking = await this.validateBookingAndPricing(bookingId);

    // Validasi User & Status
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
        tipe: PaymentType.DP, // Khusus cek tipe DP
        status: {
          in: [PaymentStatus.waiting_confirmation, PaymentStatus.paid], // Cek status aktif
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
          'Bukti DP Anda sedang diverifikasi Admin. Mohon tunggu.',
        );
      }
    }

    // Reuse Helper: Hitung nominal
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

  // Admin Input Pelunasan
  async createPelunasanByAdmin(
    bookingId: number,
    buktiBayarUrl: string | null,
  ) {
    // Reuse Helper: Validasi data booking + history pembayaran
    const booking = await this.validateBookingAndPricing(bookingId, true);

    // Reuse Helper: Hitung Sisa Tagihan
    const { remainingAmount } = this.calculateBookingFinancials(booking);

    if (remainingAmount <= 0) {
      throw new BadRequestException('Booking ini sudah LUNAS sepenuhnya.');
    }

    return this.prisma.$transaction(async (tx) => {
      // Create Payment
      const newPayment = await tx.pembayaran.create({
        data: {
          bookingId,
          tipe: PaymentType.PELUNASAN,
          jumlah: remainingAmount, // Otomatis sesuai sisa
          buktiBayarUrl,
          status: PaymentStatus.paid, // Langsung Paid
          paidAt: new Date(),
        },
      });

      // Update Booking Status
      await this.updateBookingStatus(tx, booking, BookingStatus.paid);

      // Create Log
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

  // Admin Verify Payment
  async verifyPayment(paymentId: number, dto: VerifyPaymentDto) {
    const payment = await this.prisma.pembayaran.findUnique({
      where: { id: paymentId },
      include: { booking: true },
    });

    if (!payment)
      throw new NotFoundException('Data pembayaran tidak ditemukan');

    return this.prisma.$transaction(async (tx) => {
      // 1. Update Status Pembayaran
      const updatedPayment = await tx.pembayaran.update({
        where: { id: paymentId },
        data: {
          status: dto.status,
          paidAt: dto.status === PaymentStatus.paid ? new Date() : null,
        },
      });

      // 2. Update Status Booking (Hanya jika PAID)
      if (dto.status === PaymentStatus.paid) {
        const newBookingStatus = this.determineNewStatus(payment.tipe);

        if (newBookingStatus) {
          await this.updateBookingStatus(tx, payment.booking, newBookingStatus);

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

  // Get Payment Details (Bill Info)
  async getPaymentDetails(bookingId: number) {
    const booking = await this.validateBookingAndPricing(bookingId, true);
    const { totalAmount, dpAmount, remainingAmount } =
      this.calculateBookingFinancials(booking);

    // Logic Deadline (+1 Hari)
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
  // 2. PRIVATE HELPER METHODS (The Logic Center)
  // =================================================================

  /**
   * Mengambil data booking, validasi exist, dan validasi pricing.
   * @param includePayments Jika true, akan include history pembayaran (untuk hitung sisa)
   */
  private async validateBookingAndPricing(
    bookingId: number,
    includePayments = false,
  ) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        pricing: true,
        user: { select: { name: true, email: true } },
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

  /**
   * Menghitung semua variabel keuangan booking agar konsisten.
   */
  private calculateBookingFinancials(booking: any) {
    const totalAmount = booking.pricing.totalAmount;
    const dpAmount = totalAmount * this.DP_PERCENTAGE;

    // Hitung yang sudah dibayar (hanya jika relation pembayaran di-load)
    let paidAmount = 0;
    if (booking.pembayaran && Array.isArray(booking.pembayaran)) {
      paidAmount = booking.pembayaran.reduce((sum, p) => sum + p.jumlah, 0);
    }

    const remainingAmount = totalAmount - paidAmount;

    return { totalAmount, dpAmount, paidAmount, remainingAmount };
  }

  /**
   * Menentukan Status Booking Baru berdasarkan Tipe Pembayaran
   */
  private determineNewStatus(tipe: PaymentType): BookingStatus | null {
    if (tipe === PaymentType.DP) return BookingStatus.dp_paid;
    if (tipe === PaymentType.PELUNASAN) return BookingStatus.paid;
    return null;
  }

  // Helper untuk update status booking via Transaction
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

  // Helper untuk catat log via Transaction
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
