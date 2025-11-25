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
  constructor(private prisma: PrismaService) {}

  // user upload bukti pembayaran
  async createDPByUser(
    bookingId: number,
    buktiBayarUrl: string,
    userId: number,
  ) {
    // 1. Ambil data Booking beserta Pricing-nya
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: { pricing: true }, // 👈 Wajib include pricing
    });

    // 2. Validasi Booking Ada & Pricing Ada
    if (!booking) throw new NotFoundException('Booking tidak ditemukan');
    if (!booking.pricing)
      throw new BadRequestException('Data harga booking korup/hilang');

    // 3. Security Check: Apakah user ini pemilik booking?
    if (booking.userId !== userId) {
      throw new BadRequestException('Anda tidak berhak membayar booking ini');
    }

    // 4. Validasi Status
    if (booking.status !== BookingStatus.waiting_payment) {
      throw new BadRequestException(
        'Booking ini tidak dalam status menunggu pembayaran DP',
      );
    }

    // 5. HITUNG OTOMATIS (Logic Bisnis)
    // DP adalah 50% dari totalAmount yang tercatat saat booking
    const dpAmount = booking.pricing.totalAmount * 0.5;

    // 6. Simpan ke Database
    return this.prisma.pembayaran.create({
      data: {
        bookingId: bookingId,
        tipe: PaymentType.DP,
        jumlah: dpAmount, // 👈 Sistem yang tentukan, bukan User
        buktiBayarUrl: buktiBayarUrl,
        status: PaymentStatus.waiting_confirmation,
      },
    });
  }

  //admin buat update pelunasan
  async createPelunasanByAdmin(
    bookingId: number,
    buktiBayarUrl: string | null,
  ) {
    // 1. Ambil Data Booking, Pricing, dan History Pembayaran yang SUDAH SAH (Paid)
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        pricing: true,
        pembayaran: {
          where: { status: PaymentStatus.paid }, // Ambil hanya yang statusnya 'paid'
        },
      },
    });

    // 2. Validasi Dasar
    if (!booking) throw new NotFoundException('Booking tidak ditemukan');
    if (!booking.pricing)
      throw new BadRequestException('Data pricing error/hilang');

    // 3. HITUNG SISA TAGIHAN OTOMATIS
    const totalTagihan = booking.pricing.totalAmount;

    // Hitung total uang yang sudah masuk sebelumnya (misal DP 500rb)
    const uangMasuk = booking.pembayaran.reduce(
      (total, p) => total + p.jumlah,
      0,
    );

    // Sisa yang harus dibayar sekarang
    const sisaTagihan = totalTagihan - uangMasuk;

    // Validasi: Kalau sisa tagihan <= 0, berarti sudah lunas dong?
    if (sisaTagihan <= 0) {
      throw new BadRequestException(
        'Booking ini sudah LUNAS sepenuhnya. Tidak ada tagihan tersisa.',
      );
    }

    // 4. EKSEKUSI (Pakai Transaction biar aman)
    return this.prisma.$transaction(async (tx) => {
      // A. Buat Record Pembayaran
      // (Langsung Status PAID karena Admin yang input, Nominal ambil dari sisaTagihan)
      const newPayment = await tx.pembayaran.create({
        data: {
          bookingId: booking.id,
          tipe: PaymentType.PELUNASAN, // Otomatis set Pelunasan
          jumlah: sisaTagihan, // 👈 NOMINAL OTOMATIS (Auto-Calculate)
          buktiBayarUrl: buktiBayarUrl, // Bisa ada url gambar, bisa null (kalo cash)
          status: PaymentStatus.paid, // Langsung VERIFIED
          paidAt: new Date(),
        },
      });

      // B. Update Status Booking jadi PAID (LUNAS)
      await tx.booking.update({
        where: { id: booking.id },
        data: { status: BookingStatus.paid },
      });

      // C. Catat Log
      await tx.bookingLog.create({
        data: {
          bookingId: booking.id,
          oldStatus: booking.status,
          newStatus: BookingStatus.paid,
          catatan: buktiBayarUrl
            ? 'Pelunasan diupload Admin (Bukti Transfer Terlampir)'
            : 'Pelunasan Cash diterima Admin',
        },
      });

      return newPayment;
    });
  }

  //menampilkan jumlah pembayaran
  async getPaymentDetails(bookingId: number) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      include: {
        pricing: true,
        user: { select: { name: true, email: true } }, // Info user jika perlu
      },
    });

    if (!booking) throw new NotFoundException('Booking tidak ditemukan');
    if (!booking.pricing)
      throw new NotFoundException(
        'Pricing information not found for this booking',
      );

    // Pastikan statusnya benar (hanya tampilkan tagihan jika status waiting_payment)
    // Jika status sudah 'dp_paid', frontend harusnya menampilkan "Sudah Lunas" bukan form upload

    const totalAmount = booking.pricing.totalAmount;

    // LOGIC 50% DP
    const dpAmount = totalAmount * 0.5;

    // LOGIC DEADLINE (Misal: 1x24 jam dari waktu booking dibuat/di-acc admin)
    // Asumsi: Kita pakai waktu saat Booking status berubah jadi waiting_payment (butuh history log sebenarnya),
    // tapi untuk simpelnya kita pakai createdAt + 24 jam atau logic custom kamu.
    const deadline = new Date(booking.createdAt);
    deadline.setDate(deadline.getDate() + 1); // Tambah 1 hari

    return {
      bookingId: booking.id,
      bookingNumber: booking.bookingNumber,
      status: booking.status,
      details: {
        totalTagihan: totalAmount,
        dpHarusDibayar: dpAmount, // Ini angka yang tampil di "Pembayaran DP"
        sisaPelunasan: totalAmount - dpAmount,
        deadlinePembayaran: deadline,
      },
      bankInfo: {
        bankName: 'Bank Mandiri',
        accountNumber: '2345 7890 6511',
        accountName: 'Nadifah Ramadhani',
      },
    };
  }

  // 2. Admin: Verifikasi Pembayaran
  async verifyPayment(paymentId: number, dto: VerifyPaymentDto) {
    const payment = await this.prisma.pembayaran.findUnique({
      where: { id: paymentId },
      include: { booking: true },
    });

    if (!payment)
      throw new NotFoundException('Data pembayaran tidak ditemukan');

    // Menggunakan Transaction agar update Pembayaran & Booking atomik (gagal satu, gagal semua)
    return this.prisma.$transaction(async (tx) => {
      // A. Update Status Pembayaran
      const updatedPayment = await tx.pembayaran.update({
        where: { id: paymentId },
        data: {
          status: dto.status,
          paidAt: dto.status === PaymentStatus.paid ? new Date() : null,
        },
      });

      // B. Logic Update Status Booking (HANYA Jika Admin klik "PAID")
      if (dto.status === PaymentStatus.paid) {
        let newBookingStatus: BookingStatus | undefined;

        // Logic 1: Jika ini pembayaran DP
        if (payment.tipe === PaymentType.DP) {
          // Booking status berubah dari waiting_payment -> dp_paid
          newBookingStatus = BookingStatus.dp_paid;
        }
        // Logic 2: Jika ini pembayaran PELUNASAN
        else if (payment.tipe === PaymentType.PELUNASAN) {
          // Booking status berubah dari waiting_final -> paid
          newBookingStatus = BookingStatus.paid;
        }

        // Update Booking jika ada perubahan status
        if (newBookingStatus) {
          await tx.booking.update({
            where: { id: payment.bookingId },
            data: { status: newBookingStatus },
          });

          // Catat di BookingLog (Penting untuk history)
          await tx.bookingLog.create({
            data: {
              bookingId: payment.bookingId,
              oldStatus: payment.booking.status,
              newStatus: newBookingStatus,
              catatan: `Pembayaran ${payment.tipe} diverifikasi Admin. Nominal: ${payment.jumlah}`,
            },
          });
        }
      }

      // C. Logic Jika Admin me-REJECT
      if (dto.status === PaymentStatus.rejected) {
        // Booking status tidak berubah, user harus upload ulang
        // Bisa kirim notifikasi email disini
      }

      return updatedPayment;
    });
  }

  // 3. Get History Pembayaran by Booking
  async findByBooking(bookingId: number) {
    return this.prisma.pembayaran.findMany({
      where: { bookingId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
