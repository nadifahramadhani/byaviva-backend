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

  // 1. GET Public (All Active)
  @Get('')
  findAll() {
    return this.layananService.findAll();
  }

  // 2. GET Admin All (Harus DIATAS :id)
  @Get('/admin/all')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  findAllAdmin() {
    return this.layananService.findAllAdmin();
  }

  // 3. CREATE (Admin Only)
  @Post('/create')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateLayananDto) {
    // dto sekarang wajib membawa 'konsepId'
    return this.layananService.create(dto);
  }

  // 4. UPDATE (Admin Only)
  @Put('/update/:id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateLayananDto,
  ) {
    return this.layananService.update(id, dto);
  }

  // 5. DELETE (Admin Only - Soft Delete)
  @Delete('/delete/:id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @HttpCode(HttpStatus.OK)
  async delete(@Param('id', ParseIntPipe) id: number) {
    await this.layananService.delete(id);
    return { success: true, message: 'Layanan berhasil dihapus (Soft Delete)' };
  }

  // 6. GET Detail Public (Dynamic ID - Taruh paling bawah)
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.layananService.findOne(id);
  }
}
