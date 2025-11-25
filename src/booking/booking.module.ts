import { Module } from '@nestjs/common';
import { BookingCreateService } from './services/booking-create.service';
import { BookingController } from './booking.controller';
import { BookingUpdateService } from './services/booking-update.service';
import { BookingReadService } from './services/booking-read.service';

@Module({
  controllers: [BookingController],
  providers: [BookingCreateService, BookingReadService, BookingUpdateService],

  // Exports jika module lain butuh
  exports: [BookingCreateService, BookingReadService, BookingUpdateService],
})
export class BookingModule {}
