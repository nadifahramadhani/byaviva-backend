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
  Res,
} from '@nestjs/common';
import { BookingCreateService } from './services/booking-create.service';
import { BookingReadService } from './services/booking-read.service';
import { BookingUpdateService } from './services/booking-update.service';
import { HistoryBookingService } from './services/history-booking.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { GetUser } from 'src/common/decorator/get-user.decorator';
import type { UserFromJwt } from 'src/common/types/user-from-jwt';
import { UpdateStatusDto } from './dto/update-status.dto';
import type { Response } from 'express';

@Controller('api/booking')
export class BookingController {
  constructor(
    private readonly createService: BookingCreateService,
    private readonly readService: BookingReadService,
    private readonly updateService: BookingUpdateService,
    private readonly historySevice: HistoryBookingService,
  ) {}

  // =================================================================
  // 1. ENDPOINT KHUSUS / STATIS
  // =================================================================

  @Post()
  @UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
  async create(
    @GetUser() user: UserFromJwt,
    @Body() createBookingDto: CreateBookingDto,
  ) {
    return this.createService.create(user.id, createBookingDto);
  }

  @Get('my-bookings')
  @UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
  findMyBookings(@GetUser() user: UserFromJwt) {
    return this.readService.findMyBookings(user.id);
  }

  // --- ADMIN: LIHAT SEMUA (DENGAN FILTER) ---
  @Get('admin/all')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  findAll(
    @Query('page') page: number,
    @Query('limit') limit: number,
    @Query('search') search: string,
    @Query('status') status: string,
    @Query('package') pkg: string,
    @Query('sort') sort: string,
  ) {
    return this.readService.findAll(
      page ? Number(page) : 1,
      limit ? Number(limit) : 10,
      search,
      status,
      pkg,
      sort,
    );
  }

  // --- ADMIN: LIHAT UPCOMING (DENGAN FILTER) ---
  @Get('upcooming') // Typo dipertahankan sesuai request (agar frontend tidak error)
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  findUpcoming(
    @Query('search') search: string,
    @Query('status') status: string,
    @Query('package') pkg: string,
    @Query('sort') sort: string,
  ) {
    // Kita kirim parameter filter ke service
    return this.readService.findUpcoming(search, status, pkg, sort);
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
    @Query('status') status: string,
    @Query('sort') sort: string,
    @Query('package') pkg: string,
    @GetUser() user: UserFromJwt,
  ) {
    return await this.historySevice.getHistory(
      page ? Number(page) : 1,
      limit ? Number(limit) : 10,
      search,
      user,
      status,
      sort,
      pkg,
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

  @Get('history/export')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin', 'user']))
  async exportHistory(
    @Res() res: Response,
    @Query('search') search: string,
    @Query('status') status: string,
    @Query('package') pkg: string,
    @Query('sort') sort: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @GetUser() user: UserFromJwt,
  ) {
    return this.historySevice.exportHistory(
      res,
      search,
      status,
      pkg,
      sort,
      user,
      startDate,
      endDate,
    );
  }

  // =================================================================
  // 2. ENDPOINT DINAMIS
  // =================================================================

  @Get(':id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() user: UserFromJwt,
  ) {
    return this.readService.findOne(id, user);
  }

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
