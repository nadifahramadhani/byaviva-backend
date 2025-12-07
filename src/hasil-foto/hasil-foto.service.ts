import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { UploadHasilFotoDto } from './dto/upload-hasil-foto.dto';

@Injectable()
export class HasilFotoService {
  constructor(private prisma: PrismaService) {}

  // --- UPLOAD MULTIPLE PHOTOS ---
  async uploadPhotos(
    folderId: number,
    files: Array<Express.Multer.File>,
    dto: UploadHasilFotoDto,
  ) {
    // 1. Cek Validitas Folder
    const folder = await this.prisma.folder.findUnique({
      where: { id: folderId },
    });

    if (!folder) {
      throw new NotFoundException(
        `Folder dengan ID ${folderId} tidak ditemukan`,
      );
    }

    // 2. Siapkan Data untuk Bulk Insert
    // Kita map setiap file menjadi object yang siap disimpan
    const photosData = files.map((file) => {
      const fileUrl = `/uploads/results/${file.filename}`;

      return {
        folderId: folderId,
        fileUrl: fileUrl,
        // Untuk thumbnail, idealnya pakai library 'sharp' untuk resize gambar.
        // Untuk sekarang kita samakan dulu dengan file aslinya.
        thumbnailUrl: fileUrl,
        deskripsi: dto.deskripsi || file.originalname, // Default deskripsi = nama file asli
      };
    });

    // 3. Simpan ke Database (createMany lebih efisien untuk bulk)
    await this.prisma.hasilFoto.createMany({
      data: photosData,
    });

    // 4. Return data yang baru disimpan
    return {
      message: `Berhasil mengupload ${files.length} foto ke folder "${folder.nama}"`,
      folderId: folderId,
      uploadedCount: files.length,
      files: photosData,
    };
  }

  // --- DELETE PHOTO ---
  // Fitur penting kalau admin salah upload
  async remove(id: number) {
    const foto = await this.prisma.hasilFoto.findUnique({ where: { id } });
    if (!foto) throw new NotFoundException('Foto tidak ditemukan');

    // Note: Idealnya disini hapus juga file fisiknya menggunakan fs.unlink()

    return this.prisma.hasilFoto.delete({ where: { id } });
  }
}
