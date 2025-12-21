// schedule.controller.ts
import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Delete,
  Param,
  ParseIntPipe,
  UseGuards,
} from '@nestjs/common';
import { ScheduleService } from './schedule.service';
import { CreateScheduleDto } from './dto/create-schedule.dto';
import { GetScheduleFilterDto } from './dto/get-schedule-filter.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { Public } from 'src/common/decorator/public.decorator';

@Controller('api/schedule')
export class ScheduleController {
  constructor(private readonly scheduleService: ScheduleService) {}

  @Post('/add')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  create(@Body() createScheduleDto: CreateScheduleDto) {
    return this.scheduleService.create(createScheduleDto);
  }

  @Public()
  @Get()
  // @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  findAll(@Query() filter: GetScheduleFilterDto) {
    return this.scheduleService.findAll(filter);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.scheduleService.findOne(id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.scheduleService.remove(id);
  }
}
