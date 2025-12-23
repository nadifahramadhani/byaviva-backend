import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  ParseIntPipe,
  ForbiddenException,
  Param,
  UseGuards,
} from '@nestjs/common';
import { RescheduleService } from './reschedule.service';
import { CreateRescheduleDto } from './dto/create-reschedule.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { GetUser } from 'src/common/decorator/get-user.decorator';
import type { UserFromJwt } from 'src/common/types/user-from-jwt';
import { UpdateRescheduleStatusDto } from './dto/update-reschedule-status.dto';

@Controller('api/reschedule') // Prefix URL jadi: /reschedule
export class RescheduleController {
  constructor(private readonly rescheduleService: RescheduleService) {}

  // 1. API Kalender (Dipanggil saat user klik tanggal)

  @UseGuards(JwtAuthGuard)
  @UseGuards(JwtAuthGuard, new RolesGuard(['user']))
  @Get('calendar/:bookingId')
  async getBookingCalendar(
    @Param('bookingId', ParseIntPipe) bookingId: number,
  ) {
    return await this.rescheduleService.getBookingCalendar(bookingId);
  }

  // 2. API Ajukan (Dipanggil saat tombol "Ajukan" diklik)
  // POST /reschedule/:bookingId
  @Post(':bookingId')
  @UseGuards(JwtAuthGuard, new RolesGuard(['user']))
  async createRequest(
    @GetUser() user: UserFromJwt,
    @Param('bookingId', ParseIntPipe) bookingId: number,
    @Body() dto: CreateRescheduleDto,
  ) {
    return await this.rescheduleService.createRequest(user.id, bookingId, dto);
  }

  // 3. API Status (Dipanggil di halaman Status Reschedule)
  // GET /reschedule/status/105 (dimana 105 adalah bookingId)
  @Get('status/:bookingId')
  @UseGuards(JwtAuthGuard, new RolesGuard(['user', 'admin']))
  async getRescheduleLogs(
    @GetUser() user: UserFromJwt,
    @Param('bookingId', ParseIntPipe) bookingId: number,
  ) {
    return await this.rescheduleService.getRescheduleLogs(user.id, bookingId);
  }

  @Patch(':id/update')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async updateStatusByAdmin(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() user: UserFromJwt,
    @Body() dto: UpdateRescheduleStatusDto,
  ) {
    if (user.role !== 'admin') {
      throw new ForbiddenException('Access denied');
    }
    return await this.rescheduleService.updateStatusByAdmin(id, dto);
  }

  @Get('allReschedule')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async getAllReschedules(@GetUser() user: UserFromJwt) {
    if (user.role !== 'admin') {
      throw new ForbiddenException('Access denied');
    }
    return await this.rescheduleService.getAllReschedules();
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  async getRescheduleDetail(@Param('id', ParseIntPipe) id: number) {
    return await this.rescheduleService.findOne(id);
  }
}
