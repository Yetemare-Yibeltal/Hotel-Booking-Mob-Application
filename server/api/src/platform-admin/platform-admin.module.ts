import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { PlatformAdminController } from './platform-admin.controller';
import { PlatformAdminGuard } from './platform-admin.guard';
import { PlatformAdminService } from './platform-admin.service';
import { PlatformBookingsService } from './platform-bookings.service';
import { PlatformCustomersService } from './platform-customers.service';
import { PlatformHotelsService } from './platform-hotels.service';
import { PlatformPaymentsService } from './platform-payments.service';
import { PlatformRefundsService } from './platform-refunds.service';

@Module({
  imports: [AuthModule],
  controllers: [PlatformAdminController],
  providers: [
    PlatformAdminGuard,
    PlatformAdminService,
    PlatformHotelsService,
    PlatformBookingsService,
    PlatformPaymentsService,
    PlatformRefundsService,
    PlatformCustomersService,
  ],
  exports: [
    PlatformAdminService,
    PlatformHotelsService,
    PlatformBookingsService,
    PlatformPaymentsService,
    PlatformRefundsService,
    PlatformCustomersService,
  ],
})
export class PlatformAdminModule {}
