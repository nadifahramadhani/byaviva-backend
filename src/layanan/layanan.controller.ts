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
  UseInterceptors, // [BARU]
  UploadedFile, // [BARU]
  Req, // [BARU]
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express'; // [BARU]
import type { Request } from 'express'; // <--- Tambahkan 'type'
import { LayananService } from './layanan.service';
import { CreateLayananDto } from './dto/create-layanan.dto';
import { UpdateLayananDto } from './dto/update-layanan.dto';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { createMulterOptions } from 'src/common/utils/file-upload.util';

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

  @Post('upload')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin'])) // Hanya admin yang boleh upload
  @UseInterceptors(
    // Gunakan util kamu: simpan di public/uploads, prefix nama file 'konsep'
    FileInterceptor('file', createMulterOptions('./public/uploads', 'layanan')),
  )
  uploadImage(@UploadedFile() file: Express.Multer.File, @Req() req: Request) {
    if (!file) {
      throw new Error('File tidak ditemukan');
    }

    // Construct Public URL
    const protocol = req.protocol;
    const host = req.get('host');
    const fileUrl = `${protocol}://${host}/uploads/${file.filename}`;

    return {
      success: true,
      url: fileUrl,
      fileName: file.filename,
    };
  }
  // 3. CREATE (Admin Only)
  @Post('/create')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateLayananDto) {
    // dto sekarang wajib membawa 'konsepId'
    console.log('Data Masuk ke Controller:', dto);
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
