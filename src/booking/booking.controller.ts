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
  create(
    @GetUser() user: UserFromJwt,
    @Body() createBookingDto: CreateBookingDto,
  ) {
    return this.createService.create(user.id, createBookingDto);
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
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async getHistory(
    @Query('page') page: number,
    @Query('limit') limit: number,
    @Query('search') search: string,
  ) {
    return await this.historySevice.getHistory(
      page ? Number(page) : 1,
      limit ? Number(limit) : 10,
      search,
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
