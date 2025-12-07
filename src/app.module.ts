import { Module } from '@nestjs/common';
import { CommonModule } from './common/common.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { LayananModule } from './layanan/layanan.module';
import { PortofolioModule } from './portofolio/portofolio.module';
import { AboutUsModule } from './about-us/about-us.module';
import { KonsepModule } from './konsep/konsep.module';
import { BookingModule } from './booking/booking.module';
import { PaymentModule } from './pembayaran/payment.module';
import { RescheduleModule } from './reschedule/reschedule.module';
import { ScheduleModule } from './schedule/schedule.module';

@Module({
  imports: [
    CommonModule,
    UsersModule,
    AuthModule,
    LayananModule,
    PortofolioModule,
    AboutUsModule,
    KonsepModule,
    BookingModule,
    PaymentModule,
    RescheduleModule,
    ScheduleModule,
  ],
})
export class AppModule {}
