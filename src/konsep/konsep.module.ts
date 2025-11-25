import { Module } from '@nestjs/common';
import { KonsepService } from './konsep.service';
import { KonsepController } from './konsep.controller';

@Module({
  providers: [KonsepService],
  controllers: [KonsepController]
})
export class KonsepModule {}
