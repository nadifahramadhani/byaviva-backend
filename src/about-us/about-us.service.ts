import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { Prisma, AboutUs } from '@prisma/client';
import { PrismaService } from '../common/prisma.service';
import { CreateAboutUsDto } from './dto/create-about-us.dto';
import { UpdateAboutUsDto } from './dto/update-about-us.dto';

@Injectable()
export class AboutUsService {
  constructor(private prisma: PrismaService) {}

  // CREATE: Hanya untuk inisiasi data pertama
  async create(createAboutUsDto: CreateAboutUsDto): Promise<AboutUs> {
    const existing = await this.prisma.aboutUs.findFirst();
    if (existing) {
      throw new BadRequestException('Data About Us sudah ada');
    }
    return this.prisma.aboutUs.create({ data: createAboutUsDto });
  }

  // READ: Mengambil satu-satunya entri yang ada
  async findOne(): Promise<AboutUs> {
    const aboutUs = await this.prisma.aboutUs.findFirst();
    if (!aboutUs) {
      throw new NotFoundException(`Data About Us belum tersedia`);
    }
    return aboutUs;
  }

  // UPDATE: Memperbarui entri pertama yang ditemukan
  async update(
    id: number,
    updateAboutUsDto: UpdateAboutUsDto,
  ): Promise<AboutUs> {
    const existing = await this.prisma.aboutUs.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new NotFoundException(
        `Data About Us dengan ID ${id} tidak ditemukan`,
      );
    }

    try {
      return await this.prisma.aboutUs.update({
        where: { id },
        data: updateAboutUsDto,
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(`Data About Us tidak ditemukan`);
      }
      throw error;
    }
  }

  // DELETE: Menghapus satu-satunya entri yang ada
  async remove(id: number): Promise<AboutUs> {
    const existing = await this.prisma.aboutUs.findFirst();
    if (!existing) {
      throw new NotFoundException(`Data About Us tidak ditemukan`);
    }

    try {
      return await this.prisma.aboutUs.delete({
        where: { id },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException(
          `Data About Us dengan ID ${id} tidak ditemukan`,
        );
      }
      throw error;
    }
  }
}
