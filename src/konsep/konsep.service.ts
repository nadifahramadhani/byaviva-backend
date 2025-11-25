import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { CreateKonsepDto } from './dto/create-konsep.dto';
import { Konsep } from '@prisma/client';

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

    return await this.prisma.konsep.create({
      data: dto,
    });
  }

  async findAll(): Promise<Konsep[]> {
    return await this.prisma.konsep.findMany({
      where: { isActive: true },
    });
  }

  async findAllAdmin(): Promise<Konsep[]> {
    return await this.prisma.konsep.findMany();
  }

  async findOne(id: number): Promise<Konsep> {
    const konsep = await this.prisma.konsep.findUnique({ where: { id } });

    if (!konsep) {
      throw new NotFoundException(`Konsep dengan ID ${id} tidak ditemukan`);
    }

    return konsep;
  }

  async update(id: number, dto: Partial<CreateKonsepDto>): Promise<Konsep> {
    await this.findOne(id);

    return await this.prisma.konsep.update({
      where: { id },
      data: dto,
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
