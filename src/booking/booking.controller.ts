import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  ParseIntPipe,
  Patch,
  Query,
} from '@nestjs/common';
import { BookingCreateService } from './services/booking-create.service';
import { BookingReadService } from './services/booking-read.service';
import { BookingUpdateService } from './services/booking-update.service';
import { HistoryBookingService } from './services/history-booking.service'; // Pastikan import ini ada
import { CreateBookingDto } from './dto/create-booking.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { GetUser } from 'src/common/decorator/get-user.decorator';
import type { UserFromJwt } from 'src/common/types/user-from-jwt';
import { UpdateStatusDto } from './dto/update-status.dto';

@Controller('api/booking')
export class BookingController {
  constructor(
    private readonly createService: BookingCreateService,
    private readonly readService: BookingReadService,
    private readonly updateService: BookingUpdateService,
    private readonly historySevice: HistoryBookingService,
  ) {}

  // =================================================================
  // 1. ENDPOINT KHUSUS / STATIS (WAJIB DI TARUH DI ATAS)
  // =================================================================

  // 1. BUAT BOOKING BARU
  @Post()
  @UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
  async create(
    @GetUser() user: UserFromJwt,
    @Body() createBookingDto: CreateBookingDto,
  ) {
    try {
      console.log('================= MULAI DEBUG BOOKING =================');
      console.log('1. User yang request:', user);
      console.log(
        '2. Data dari Frontend:',
        JSON.stringify(createBookingDto, null, 2),
      );

      if (!user || !user.id) {
        throw new Error('FATAL: User ID tidak terdeteksi dari Token!');
      }

      console.log('3. Mengirim data ke Service...');
      const result = await this.createService.create(user.id, createBookingDto);

      console.log('4. SUKSES! Hasil:', result);
      console.log('================= SELESAI DEBUG =================');

      return result;
    } catch (error) {
      console.error('!!!!!!!!!!!!!!!!!! TERJADI ERROR !!!!!!!!!!!!!!!!!!');
      console.error('Pesan Error:', error.message);
      console.error('Stack Trace:', error.stack);
      console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');

      // Lempar error agar Frontend tahu (tapi server tidak crash total)
      throw error;
    }
  }

  // 2. LIHAT HISTORY SAYA
  @Get('my-bookings')
  @UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
  findMyBookings(@GetUser() user: UserFromJwt) {
    return this.readService.findMyBookings(user.id);
  }

  // 3. ADMIN: LIHAT SEMUA
  @Get('admin/all')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  findAll() {
    return this.readService.findAll();
  }

  @Get('upcooming')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  findUpcoming() {
    return this.readService.findUpcoming();
  }

  // --- DASHBOARD & STATISTIK ---

  @Get('summary')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async getSummary() {
    return await this.historySevice.getSummaryCards();
  }

  @Get('history')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin', 'user']))
  async getHistory(
    @Query('page') page: number,
    @Query('limit') limit: number,
    @Query('search') search: string,
    @GetUser() user: UserFromJwt, // 2. Tangkap data user dari Token
  ) {
    return await this.historySevice.getHistory(
      page ? Number(page) : 1,
      limit ? Number(limit) : 10,
      search,
      user, // 3. Kirim data user ke Service
    );
  }

  @Get('chart-status')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async getChartStatus() {
    return await this.historySevice.getChartStatus();
  }

  @Get('chart-package')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async getChartPackages() {
    return await this.historySevice.getChartPackages();
  }

  @Get('chart-income')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async getChartIncome(@Query('year') year: number) {
    return await this.historySevice.getChartIncome(
      year || new Date().getFullYear(),
    );
  }

  // =================================================================
  // 2. ENDPOINT DINAMIS / PARAMETER (WAJIB DI TARUH PALING BAWAH)
  // =================================================================

  // 4. LIHAT DETAIL SATU BOOKING (:id menangkap APAPUN, jadi harus terakhir)
  @Get(':id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() user: UserFromJwt,
  ) {
    return this.readService.findOne(id, user);
  }

  // 5. UPDATE STATUS
  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStatusDto,
    @GetUser() user: UserFromJwt,
  ) {
    return this.updateService.updateStatus(id, dto, user.name || 'Admin');
  }
}
