import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { CreateKonsepDto } from './dto/create-konsep.dto';
// Saya ubah return type-nya biar gak error karena sekarang ada properti 'layanans'
import { Konsep, Layanan } from '@prisma/client';

@Injectable()
export class KonsepService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateKonsepDto): Promise<Konsep> {
    const existing = await this.prisma.konsep.findFirst({
      where: { judul: dto.judul },
    });

    if (existing) {
      throw new BadRequestException('Konsep dengan judul tersebut sudah ada');
    }

    // Pastikan DTO kamu sudah TIDAK ada field 'harga' dan 'kategori' manual ya,
    // karena di schema baru kolom itu sudah dihapus dari tabel Konsep.
    return await this.prisma.konsep.create({
      data: dto,
    });
  }

  // PUBLIC: Hanya ambil Konsep yang Aktif
  async findAll(): Promise<Konsep[]> {
    return await this.prisma.konsep.findMany({
      where: { isActive: true },
      // Opsional: Kalau di halaman depan mau langsung nampilin list layanannya,
      // uncomment baris di bawah ini. Tapi biasanya halaman depan cukup thumbnail konsep aja.
      // include: { layanans: true },
    });
  }

  // ADMIN: Ambil Semua + Tampilkan Layanan di dalamnya
  async findAllAdmin(): Promise<(Konsep & { layanans: Layanan[] })[]> {
    return await this.prisma.konsep.findMany({
      orderBy: { id: 'asc' },
      include: {
        layanans: true, // <--- UPDATE: Admin bisa lihat paket apa aja di dlm konsep ini
      },
    });
  }

  // PUBLIC DETAIL: Ini yang paling PENTING!
  // Saat user klik 1 konsep, sistem otomatis bawa 5 paket layanannya.
  async findOne(id: number) {
    const konsep = await this.prisma.konsep.findUnique({
      where: { id },
      include: {
        layanans: {
          where: { isActive: true }, // Hanya tampilkan layanan yang aktif ke user
          orderBy: { harga: 'asc' }, // Urutkan dari paket termurah
        },
      },
    });

    if (!konsep) {
      throw new NotFoundException(`Konsep dengan ID ${id} tidak ditemukan`);
    }

    return konsep;
  }

  async update(id: number, dto: Partial<CreateKonsepDto>): Promise<Konsep> {
    // [DEBUG] Cek apakah fotoUrl ada di sini
    console.log('Update Service menerima data:', dto);

    await this.findOne(id);

    return await this.prisma.konsep.update({
      where: { id },
      data: dto, // Prisma akan update semua field yang ada di object 'dto'
    });
  }

  async remove(id: number) {
    await this.findOne(id);

    return await this.prisma.konsep.update({
      where: { id },
      data: { isActive: false },
    });
  }
}
