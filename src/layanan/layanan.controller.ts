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

import { LayananService } from './layanan.service';
import { CreateLayananDto } from './dto/create-layanan.dto';
import { UpdateLayananDto } from './dto/update-layanan.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';

@Controller('api/layanan')
export class LayananController {
  constructor(private readonly layananService: LayananService) {}

  // GET public
  @Get('')
  findAll() {
    return this.layananService.findAll();
  }

  // GET by id public
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.layananService.findOne(id);
  }

  // GET Admin Only (Menampilkan SEMUA termasuk yang non-aktif/deleted)
  // Endpoint ini memanfaatkan function findAllAdmin yang sudah kita buat di Service
  @Get('/admin/all')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  findAllAdmin() {
    return this.layananService.findAllAdmin();
  }

  // CREATE admin only
  @Post('/create')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateLayananDto) {
    return this.layananService.create(dto);
  }

  // UPDATE admin only
  @Put('/update/:id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLayananDto,
  ) {
    return this.layananService.update(id, dto);
  }

  // DELETE admin only
  @Delete('/delete/:id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @HttpCode(HttpStatus.OK)
  async delete(@Param('id', ParseIntPipe) id: number) {
    await this.layananService.delete(id);
    return { success: true, message: 'Layanan berhasil dihapus' };
  }
}
