import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { CreateLayananDto } from './dto/create-layanan.dto';
import { UpdateLayananDto } from './dto/update-layanan.dto';
import { Layanan } from '@prisma/client';

@Injectable()
export class LayananService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateLayananDto): Promise<Layanan> {
    // 1. Cek Duplikasi Nama Layanan
    const existingName = await this.prisma.layanan.findFirst({
      where: { nama: dto.nama },
    });

    if (existingName) {
      throw new BadRequestException(
        `Layanan dengan nama "${dto.nama}" sudah ada`,
      );
    }

    // 2. [BARU] Cek apakah Konsep ID valid/ada di database
    // Pastikan dto.konsepId dikirim dari FE/Postman
    const konsepExists = await this.prisma.konsep.findUnique({
      where: { id: dto.konsepId },
    });

    if (!konsepExists) {
      throw new NotFoundException(
        `Konsep dengan ID ${dto.konsepId} tidak ditemukan. Pastikan membuat Layanan di bawah Konsep yang benar.`,
      );
    }

    // 3. Create Data
    return this.prisma.layanan.create({
      data: {
        ...dto,
        // konsepId otomatis masuk dari ...dto jika nama fieldnya sama
      },
      include: {
        konsep: true, // Opsional: Langsung return data dengan info konsepnya
      },
    });
  }

  // Method untuk Public / User
  async findAll() {
    return this.prisma.layanan.findMany({
      where: {
        isActive: true, // Hanya yang aktif
      },
      include: {
        konsep: true, // [BARU] Tampilkan data Konsep Induknya supaya rapi
      },
      orderBy: {
        id: 'asc',
      },
    });
  }

  // Method Khusus Admin Dashboard
  async findAllAdmin() {
    return this.prisma.layanan.findMany({
      include: {
        konsep: true, // [BARU] Admin juga butuh lihat ini layanan milik konsep siapa
      },
      orderBy: {
        id: 'asc',
      },
    });
  }

  async findOne(id: number) {
    const layanan = await this.prisma.layanan.findUnique({
      where: { id },
      include: {
        konsep: true, // [BARU] Detail layanan harus memuat info konsepnya
      },
    });

    if (!layanan) {
      throw new NotFoundException('Layanan tidak ditemukan');
    }

    return layanan;
  }

  async update(id: number, dto: UpdateLayananDto) {
    await this.findOne(id); // Pastikan data ada

    // Opsional: Jika user ingin mengubah konsepId saat update,
    // kamu bisa tambahkan validasi konsepExists lagi di sini.

    return this.prisma.layanan.update({
      where: { id },
      data: dto,
      include: {
        konsep: true,
      },
    });
  }

  // Soft Delete
  async delete(id: number) {
    await this.findOne(id);

    return this.prisma.layanan.update({
      where: { id },
      data: {
        isActive: false,
      },
    });
  }
}
