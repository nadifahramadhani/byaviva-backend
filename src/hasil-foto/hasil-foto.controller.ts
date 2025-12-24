import {
  Controller,
  Post,
  UseInterceptors,
  UploadedFiles,
  Param,
  Body,
  ParseIntPipe,
  UseGuards,
  BadRequestException,
  Delete,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express'; // Pake FILES (Plural)
import { HasilFotoService } from './hasil-foto.service';
import { UploadHasilFotoDto } from './dto/upload-hasil-foto.dto';
import { JwtAuthGuard } from 'src/common/guards/jwt-auth.guard';
import { RolesGuard } from 'src/common/guards/roles.guard';
import { createMulterOptions } from 'src/common/utils/file-upload.util';

@Controller('api/hasil-foto')
export class HasilFotoController {
  constructor(private readonly hasilFotoService: HasilFotoService) {}

  // --- UPLOAD PHOTOS (ADMIN ONLY) ---
  // POST /api/hasil-foto/upload/:folderId
  @Post('upload/:folderId')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin'])) // Hanya Admin yang boleh setor foto
  @UseInterceptors(
    // Max 20 file sekali upload, simpan di folder './uploads/results'
    FilesInterceptor('files', 20, {
      ...createMulterOptions('./public/uploads/results', 'foto'),
      // [PERBAIKAN] Tambahkan opsi limits di sini
      limits: {
        fileSize: 50 * 1024 * 1024, // Limit per file: 50 MB (sesuaikan kebutuhan)
      },
    }),
  )
  async uploadMultiple(
    @Param('folderId', ParseIntPipe) folderId: number,
    @UploadedFiles() files: Array<Express.Multer.File>,
    @Body() dto: UploadHasilFotoDto,
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException('Tidak ada file yang diupload');
    }

    return this.hasilFotoService.uploadPhotos(folderId, files, dto);
  }

  // --- DELETE PHOTO (ADMIN ONLY) ---
  @Delete(':id')
  @UseGuards(JwtAuthGuard, new RolesGuard(['admin']))
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.hasilFotoService.remove(id);
  }
}
