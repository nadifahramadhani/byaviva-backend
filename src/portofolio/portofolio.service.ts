import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma.service';
import { CreatePortfolioDto } from './dto/create-portfolio.dto';
import { UpdatePortfolioDto } from './dto/update-portfolio.dto';
import { Prisma, Portfolio } from '@prisma/client';

// Tipe helper untuk operasi pembersihan
type PortfolioDtoType = CreatePortfolioDto | UpdatePortfolioDto;

@Injectable()
export class PortofolioService {
  constructor(private prisma: PrismaService) {}

  /**
   * Helper function untuk membersihkan DTO dan mengonversi tipe data.
   * - Menghapus properti 'undefined'.
   * - Mengubah 'tanggal' string menjadi objek Date.
   */
  private transformData(
    dto: PortfolioDtoType,
  ): Prisma.PortfolioCreateInput | Prisma.PortfolioUpdateInput {
    // 1. Membersihkan DTO dari properti yang nilainya 'undefined'
    // Menggunakan tipe DTO Union untuk akses properti yang aman
    const rawData = Object.fromEntries(
      Object.entries(dto).filter(([, value]) => value !== undefined),
    );

    // Casting awal ke tipe yang memungkinkan modifikasi (Update/Create Input)
    // Berikan index signature agar kita bisa menetapkan properti dinamis seperti 'tanggal'
    const cleanedData = rawData as Prisma.PortfolioUpdateInput &
      Record<string, any>;

    // 2. Mengubah tanggal string menjadi objek Date
    // Kita perlu memeriksa apakah 'tanggal' ada dan bertipe string,
    // karena di skema DTO kita, 'tanggal' adalah string.
    if (rawData.tanggal && typeof rawData.tanggal === 'string') {
      const dateObject = new Date(rawData.tanggal);

      // Lakukan pengecekan validasi tanggal
      if (isNaN(dateObject.getTime())) {
        throw new BadRequestException(
          'Format tanggal tidak valid (harus ISO-8601 lengkap)',
        );
      }

      // Terapkan objek Date yang sudah dikonversi
      cleanedData.tanggal = dateObject;
    }

    // 3. Pastikan createdAt tidak dikirim ke Prisma
    delete cleanedData.createdAt;

    // Perhatikan: Karena PortofolioCreateInput/UpdateInput hanya berbeda
    // pada properti relasi (yang tidak ada di sini), kita dapat mengembalikan
    // UpdateInput, dan TypeScript ak an menerimanya saat di-cast di metode create/update.
    return cleanedData;
  }

  // POST /portfolio
  async create(createPortfolioDto: CreatePortfolioDto): Promise<Portfolio> {
    const data = this.transformData(
      createPortfolioDto,
    ) as Prisma.PortfolioCreateInput;
    return this.prisma.portfolio.create({
      data: data,
    });
  }

  // GET /portfolio
  async findAll(): Promise<Portfolio[]> {
    return this.prisma.portfolio.findMany();
  }

  // GET /portfolio/:id
  async findOne(id: number): Promise<Portfolio> {
    const portfolio = await this.prisma.portfolio.findUnique({
      where: { id },
    });

    if (!portfolio) {
      throw new NotFoundException(`Portfolio dengan ID ${id} tidak ditemukan`);
    }

    return portfolio;
  }

  // PATCH /portfolio/:id
  async update(
    id: number,
    updatePortfolioDto: UpdatePortfolioDto,
  ): Promise<Portfolio> {
    const data = this.transformData(
      updatePortfolioDto,
    ) as Prisma.PortfolioUpdateInput;

    try {
      return await this.prisma.portfolio.update({
        where: { id },
        data: data,
      });
    } catch (error) {
      // Menangani kasus jika ID tidak ditemukan (Prisma Error Code P2025)
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          `Portfolio dengan ID ${id} tidak ditemukan`,
        );
      }
      throw error;
    }
  }

  // DELETE /portfolio/:id
  async remove(id: number): Promise<Portfolio> {
    try {
      return await this.prisma.portfolio.delete({
        where: { id },
      });
    } catch (error) {
      // Menangani kasus jika ID tidak ditemukan (Prisma Error Code P2025)
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          `Portfolio dengan ID ${id} tidak ditemukan`,
        );
      }
      throw error;
    }
  }
}
