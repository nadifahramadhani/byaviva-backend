import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service'; // Sesuaikan path ini jika perlu
import { CreateLayananDto } from './dto/create-layanan.dto';
import { UpdateLayananDto } from './dto/update-layanan.dto';
import { Layanan } from '@prisma/client';

@Injectable()
export class LayananService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateLayananDto): Promise<Layanan> {
    // REVISI: Cek apakah nama layanan sudah ada (Duplikasi Nama),
    // bukan cek apakah tabel ada isinya.
    const existing = await this.prisma.layanan.findFirst({
      where: {
        nama: dto.nama, // Cek spesifik nama
      },
    });

    if (existing) {
      throw new BadRequestException(
        `Layanan dengan nama "${dto.nama}" sudah ada`,
      );
    }

    return this.prisma.layanan.create({
      data: {
        ...dto,
        // isActive defaultnya true dari database/DTO, jadi aman
      },
    });
  }

  // Method untuk Public / User (Hanya tampilkan yang Aktif)
  async findAll() {
    return this.prisma.layanan.findMany({
      where: {
        isActive: true, // <--- FILTER PENTING: Hanya ambil yang aktif
      },
    });
  }

  // OPSIONAL: Method Khusus Admin Dashboard (Tampilkan Semua termasuk yang dihapus/hidden)
  // Bisa kamu pakai di controller khusus admin nanti
  async findAllAdmin() {
    return this.prisma.layanan.findMany({});
  }

  async findOne(id: number) {
    const layanan = await this.prisma.layanan.findUnique({
      where: { id },
    });

    if (!layanan) {
      throw new NotFoundException('Layanan tidak ditemukan');
    }

    return layanan;
  }

  async update(id: number, dto: UpdateLayananDto) {
    await this.findOne(id); // Pastikan data ada

    return this.prisma.layanan.update({
      where: { id },
      data: dto,
    });
  }

  // REVISI BESAR: SOFT DELETE
  async delete(id: number) {
    await this.findOne(id); // Pastikan data ada

    // JANGAN GUNAKAN .delete(), TAPI GUNAKAN .update()
    return this.prisma.layanan.update({
      where: { id },
      data: {
        isActive: false, // Sembunyikan paket, jangan hapus datanya
      },
    });
  }
}
