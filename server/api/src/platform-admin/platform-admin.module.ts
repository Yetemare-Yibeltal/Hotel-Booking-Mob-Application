import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { PlatformAdminController } from './platform-admin.controller';
import { PlatformAdminGuard } from './platform-admin.guard';
import { PlatformAuditLogService } from './platform-audit-log.service';
import { PlatformAdminService } from './platform-admin.service';
import { PlatformBookingsService } from './platform-bookings.service';
import { PlatformCustomersService } from './platform-customers.service';
import { PlatformHotelCreationService } from './platform-hotel-creation.service';
import { PlatformHotelStatusService } from './platform-hotel-status.service';
import { PlatformHotelStaffService } from './platform-hotel-staff.service';
import { PlatformHotelsService } from './platform-hotels.service';
import { PlatformPaymentsService } from './platform-payments.service';
import { PlatformRefundsService } from './platform-refunds.service';
import { PlatformRolesService } from './platform-roles.service';

@Module({
  imports: [AuthModule],
  controllers: [PlatformAdminController],
  providers: [
    PlatformAdminGuard,
    PlatformAuditLogService,
    PlatformAdminService,
    PlatformHotelsService,
    PlatformHotelCreationService,
    PlatformHotelStatusService,
    PlatformHotelStaffService,
    PlatformHotelStaffService,
    PlatformBookingsService,
    PlatformPaymentsService,
    PlatformRefundsService,
    PlatformCustomersService,
    PlatformRolesService,
  ],
  exports: [
    PlatformAdminService,
    PlatformHotelsService,
    PlatformHotelCreationService,
    PlatformHotelStatusService,
    PlatformBookingsService,
    PlatformPaymentsService,
    PlatformRefundsService,
    PlatformCustomersService,
    PlatformRolesService,
  ],
})
export class PlatformAdminModule {}
