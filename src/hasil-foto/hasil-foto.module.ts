import { Module } from '@nestjs/common';
import { HasilFotoService } from './hasil-foto.service';
import { HasilFotoController } from './hasil-foto.controller';

@Module({
  controllers: [HasilFotoController],
  providers: [HasilFotoService],
})
export class HasilFotoModule {}
