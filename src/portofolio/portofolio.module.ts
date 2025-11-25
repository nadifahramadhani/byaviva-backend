import { Module } from '@nestjs/common';
import { PortofolioService } from './portofolio.service';
import { PortofolioController } from './portofolio.controller';

@Module({
  providers: [PortofolioService],
  controllers: [PortofolioController],
})
export class PortofolioModule {}
