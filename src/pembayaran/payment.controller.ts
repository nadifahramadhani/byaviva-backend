import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  ParseIntPipe,
  Patch,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { PaymentService } from './payment.service';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { PaymentType } from '@prisma/client';
import { GetUser } from 'src/common/decorator/get-user.decorator';
import type { UserFromJwt } from 'src/common/types/user-from-jwt';

@Controller('api/payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  // 1. USER: UPLOAD BUKTI BAYAR DP
  @Post('dp/:bookingId')
  @UseGuards(JwtAuthGuard, new RolesGuard(['user']))
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/payments',
        filename: (req, file, cb) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          cb(null, `dp-${uniqueSuffix}${ext}`);
        },
      }),
      limits: { fileSize: 2 * 1024 * 1024 },
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png)$/)) {
          return cb(
            new BadRequestException('Hanya file gambar yang diperbolehkan!'),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  async createDP(
    @Param('bookingId', ParseIntPipe) bookingId: number, // 👈 ID ambil dari URL
    @UploadedFile() file: Express.Multer.File,
    @GetUser() user: UserFromJwt,
  ) {
    if (!file) throw new BadRequestException('Bukti pembayaran wajib diupload');

    const buktiBayarUrl = `/uploads/payments/${file.filename}`;

    // Kita panggil service HANYA dengan ID dan File URL
    // Jumlah uang dihitung otomatis di dalam service
    return this.paymentService.createDPByUser(
      bookingId,
      buktiBayarUrl,
      user.id,
    );
  }

  // 2. ADMIN: INPUT PELUNASAN MANUAL
  @Post('admin/pelunasan/:bookingId')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: './uploads/payments',
        filename: (req, file, cb) => {
          const uniqueSuffix =
            Date.now() + '-' + Math.round(Math.random() * 1e9);
          const ext = extname(file.originalname);
          cb(null, `admin-lunas-${uniqueSuffix}${ext}`);
        },
      }),
      limits: { fileSize: 2 * 1024 * 1024 },
      fileFilter: (req, file, cb) => {
        if (!file.mimetype.match(/\/(jpg|jpeg|png)$/)) {
          return cb(
            new BadRequestException('Hanya file gambar yang diperbolehkan!'),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  async createPelunasan(
    @Param('bookingId', ParseIntPipe) bookingId: number, // 👈 ID diambil dari URL
    @UploadedFile() file?: Express.Multer.File, // 👈 File Opsional (pake tanda ?)
  ) {
    // Logic: Jika admin upload file, ambil URL-nya. Jika tidak (Cash), null.
    const buktiUrl = file ? `/uploads/payments/${file.filename}` : null;

    // Panggil service "Pintar" tadi
    return this.paymentService.createPelunasanByAdmin(bookingId, buktiUrl);
  }

  // 3. ADMIN: VERIFIKASI PEMBAYARAN (ACC/REJECT DP)
  @Patch(':id/verify')
  // Hanya Admin yang boleh memverifikasi
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async verify(
    @Param('id', ParseIntPipe) id: number,
    @Body() verifyDto: VerifyPaymentDto,
  ) {
    return this.paymentService.verifyPayment(id, verifyDto);
  }

  // 4. USER & ADMIN: LIHAT INFO TAGIHAN (BILL INFO)
  // Dipakai di halaman frontend saat mau upload bukti bayar
  @Get('bill-info/:bookingId')
  // User butuh lihat, Admin juga butuh lihat kalau ada yang tanya
  @UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
  async getBillInfo(@Param('bookingId', ParseIntPipe) bookingId: number) {
    return this.paymentService.getPaymentDetails(bookingId);
  }

  // 5. USER & ADMIN: HISTORY PEMBAYARAN PER BOOKING
  @Get('history/:bookingId')
  // User lihat history bayarnya sendiri, Admin checking
  @UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
  async getHistory(@Param('bookingId', ParseIntPipe) bookingId: number) {
    return this.paymentService.findByBooking(bookingId);
  }
}
