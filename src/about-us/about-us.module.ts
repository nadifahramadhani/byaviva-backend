import { Module } from '@nestjs/common';
import { AboutUsService } from './about-us.service';
import { AboutUsController } from './about-us.controller';

@Module({
  providers: [AboutUsService],
  controllers: [AboutUsController],
})
export class AboutUsModule {}
