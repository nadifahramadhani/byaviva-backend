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
  Res,
  StreamableFile,
} from '@nestjs/common';
import { PaymentService } from './payment.service';
import { VerifyPaymentDto } from './dto/verify-payment.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { GetUser } from 'src/common/decorator/get-user.decorator';
import type { UserFromJwt } from 'src/common/types/user-from-jwt';
// Import Utility yang baru kita buat
import { createMulterOptions } from 'src/common/utils/file-upload.util';
import type { Response } from 'express';
import { createReadStream } from 'fs';
import { join } from 'path';

@Controller('api/payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  // 1. USER: UPLOAD BUKTI BAYAR DP
  @Post('dp/:bookingId')
  @UseGuards(JwtAuthGuard, new RolesGuard(['user']))
  @UseInterceptors(
    // 👇 Panggil fungsi config disini, lebih rapi & reusable
    FileInterceptor('file', createMulterOptions('./uploads/payments', 'dp')),
  )
  async createDP(
    @Param('bookingId', ParseIntPipe) bookingId: number,
    @UploadedFile() file: Express.Multer.File,
    @GetUser() user: UserFromJwt,
  ) {
    if (!file) throw new BadRequestException('Bukti pembayaran wajib diupload');

    // Helper kecil untuk generate URL (bisa juga dibuat method private kalau mau)
    const buktiBayarUrl = this.getBookingFileUrl(file);

    return this.paymentService.createDPByUser(
      bookingId,
      buktiBayarUrl,
      user.id,
    );
  }

  // 2. ADMIN: INPUT PELUNASAN MANUAL
  @Post('pelunasan/:bookingId')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @UseInterceptors(
    // 👇 Panggil fungsi yang sama, cuma ganti prefix jadi 'admin-lunas'
    FileInterceptor(
      'file',
      createMulterOptions('./uploads/payments', 'admin-lunas'),
    ),
  )
  async createPelunasan(
    @Param('bookingId', ParseIntPipe) bookingId: number,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    const buktiUrl = file ? this.getBookingFileUrl(file) : null;
    return this.paymentService.createPelunasanByAdmin(bookingId, buktiUrl);
  }

  // ... (Endpoint Verify, Bill-Info, History TETAP SAMA) ...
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

  // 👇 Private Helper Method untuk generate URL path
  private getBookingFileUrl(file: Express.Multer.File): string {
    return `/uploads/payments/${file.filename}`;
  }

  // @Get('uploads/payments/:filename')
  // async getFile(@Param('filename') filename: string, @Res() res: Response) {
  //   const filePath = join(process.cwd(), 'uploads/payments', filename);

  //   // Kirim file ke browser
  //   return res.sendFile(filePath);
  // }
}
