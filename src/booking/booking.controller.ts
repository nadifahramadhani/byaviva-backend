import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  ParseIntPipe,
  Patch,
} from '@nestjs/common';
import { BookingCreateService } from './services/booking-create.service';
import { BookingReadService } from './services/booking-read.service';
import { BookingUpdateService } from './services/booking-update.service';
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
  ) {}

  // 1. BUAT BOOKING BARU (User & Admin)
  @Post()
  // Gunakan RolesGuard dengan array ['user', 'admin']
  // Ini memungkinkan BAIK user MAUPUN admin untuk create booking
  @UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
  create(
    @GetUser() user: UserFromJwt,
    @Body() createBookingDto: CreateBookingDto,
  ) {
    return this.createService.create(user.id, createBookingDto);
  }

  // 2. LIHAT HISTORY BOOKING SAYA (User & Admin)
  @Get('my-bookings')
  @UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
  findMyBookings(@GetUser() user: UserFromJwt) {
    return this.readService.findMyBookings(user.id);
  }

  // 3. LIHAT SEMUA BOOKING (Admin Dashboard Only)
  @Get('admin/all')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin'])) // Hanya admin
  findAll() {
    return this.readService.findAll();
  }

  // 4. LIHAT DETAIL SATU BOOKING (User & Admin)
  @Get(':id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() user: UserFromJwt, // Ambil data user dari Token
  ) {
    return this.readService.findOne(id, user);
  }

  // 5. UPDATE STATUS BOOKING (Admin Only)
  // URL: PATCH /api/booking/81/status
  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin'])) // Hanya Admin yang boleh bebas ubah status
  async updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateStatusDto,
    @GetUser() user: UserFromJwt,
  ) {
    // Kita kirim nama user/admin untuk keperluan log otomatis
    return this.updateService.updateStatus(id, dto, user.name || 'Admin');
  }
}
