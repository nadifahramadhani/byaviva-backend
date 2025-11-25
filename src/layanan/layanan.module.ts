import { Module } from '@nestjs/common';
import { PrismaService } from 'src/common/prisma.service';
import { LayananService } from './layanan.service';
import { LayananController } from './layanan.controller';

@Module({
  controllers: [LayananController],
  providers: [LayananService, PrismaService],
})
export class LayananModule {}
