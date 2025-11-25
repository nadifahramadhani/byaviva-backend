import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Put,
  Delete,
  UseGuards,
  ParseIntPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import { KonsepService } from './konsep.service';
import { CreateKonsepDto } from './dto/create-konsep.dto';
import { UpdateKonsepDto } from './dto/update-konsep.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';

@Controller('api/konsep')
export class KonsepController {
  constructor(private readonly konsepService: KonsepService) {}

  // GET public (Hanya menampilkan yang Active)
  @Get('')
  findAll() {
    return this.konsepService.findAll();
  }

  // GET Admin Only (Menampilkan SEMUA termasuk yang non-aktif/deleted)
  // Endpoint ini memanfaatkan function findAllAdmin yang sudah kita buat di Service
  @Get('/admin/all')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  findAllAdmin() {
    return this.konsepService.findAllAdmin();
  }

  // GET by id public
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.konsepService.findOne(id);
  }

  // CREATE admin only
  @Post('/create')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateKonsepDto) {
    return this.konsepService.create(dto);
  }

  // UPDATE admin only
  @Put('/update/:id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateKonsepDto,
  ) {
    return this.konsepService.update(id, dto);
  }

  // DELETE admin only (Soft Delete)
  @Delete('/delete/:id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @HttpCode(HttpStatus.OK)
  async delete(@Param('id', ParseIntPipe) id: number) {
    await this.konsepService.remove(id);
    return { success: true, message: 'Konsep berhasil dihapus (soft delete)' };
  }
}
