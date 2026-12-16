import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../prisma/prisma.module';
import { BookingsController } from './bookings.controller';
import { BookingsService } from './bookings.service';
import { StaffBookingActionsService } from './staff-booking-actions.service';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [BookingsController],
  providers: [BookingsService, StaffBookingActionsService],
  exports: [BookingsService, StaffBookingActionsService],
})
export class BookingsModule {}
