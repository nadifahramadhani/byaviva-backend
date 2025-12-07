import { Module } from '@nestjs/common';
import { RescheduleService } from './reschedule.service';
import { RescheduleController } from './reschedule.controller';

@Module({
  providers: [RescheduleService],
  controllers: [RescheduleController],
})
export class RescheduleModule {}
