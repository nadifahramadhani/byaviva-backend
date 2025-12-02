import { Module } from '@nestjs/common';
import { BookingCreateService } from './services/booking-create.service';
import { BookingController } from './booking.controller';
import { BookingUpdateService } from './services/booking-update.service';
import { BookingReadService } from './services/booking-read.service';
import { HistoryBookingService } from './services/history-booking.service';

@Module({
  controllers: [BookingController],
  providers: [
    BookingCreateService,
    BookingReadService,
    BookingUpdateService,
    HistoryBookingService,
  ],

  // Exports jika module lain butuh
  exports: [
    BookingCreateService,
    BookingReadService,
    BookingUpdateService,
    HistoryBookingService,
  ],
})
export class BookingModule {}
