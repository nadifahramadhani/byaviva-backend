import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { UploadHasilFotoDto } from './dto/upload-hasil-foto.dto';
import * as fs from 'fs'; // [IMPORT]
import * as path from 'path'; // [IMPORT]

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

    // [MODIFIKASI] Tentukan Base URL Server Backend
    // Sebaiknya ambil dari .env, tapi kita beri default http://localhost:3000
    const baseUrl = process.env.APP_URL || 'http://localhost:3000';

    // 2. Siapkan Data untuk Bulk Insert
    const photosData = files.map((file) => {
      // [MODIFIKASI] Gabungkan Base URL dengan Path File
      // Hasilnya: "http://localhost:3000/uploads/results/foto-abc.png"
      const fileUrl = `${baseUrl}/uploads/results/${file.filename}`;

      return {
        folderId: folderId,
        fileUrl: fileUrl, // <--- Sekarang ini sudah URL lengkap
        thumbnailUrl: fileUrl,
        deskripsi: dto.deskripsi || file.originalname,
      };
    });

    // 3. Simpan ke Database
    await this.prisma.hasilFoto.createMany({
      data: photosData,
    });

    // 4. Return data
    return {
      message: `Berhasil mengupload ${files.length} foto ke folder "${folder.nama}"`,
      folderId: folderId,
      uploadedCount: files.length,
      files: photosData,
    };
  }

  // --- DELETE PHOTO ---
  async remove(id: number) {
    // 1. Cari data foto di database
    const foto = await this.prisma.hasilFoto.findUnique({ where: { id } });
    if (!foto) throw new NotFoundException('Foto tidak ditemukan');

    // 2. Hapus File Fisik
    try {
      // Logic: Ambil nama file dari URL (http://localhost:3000/.../namafile.png)
      // Kita split berdasarkan '/' dan ambil bagian terakhir
      const fileName = foto.fileUrl.split('/').pop();

      if (fileName) {
        // Gabungkan path ke folder public fisik
        const filePath = path.join(
          process.cwd(),
          'public/uploads/results',
          fileName,
        );

        // Cek apakah file ada, lalu hapus
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
      }
    } catch (error) {
      console.error('Gagal menghapus file fisik:', error);
      // Kita lanjutkan delete DB meskipun file fisik gagal dihapus (opsional)
    }

    // 3. Hapus data dari Database
    return this.prisma.hasilFoto.delete({ where: { id } });
  }
}
