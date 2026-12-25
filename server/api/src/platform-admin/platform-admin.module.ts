import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { PlatformAdminController } from './platform-admin.controller';
import { PlatformAdminGuard } from './platform-admin.guard';
import { PlatformAuditLogService } from './platform-audit-log.service';
import { PlatformAdminService } from './platform-admin.service';
import { PlatformBookingsService } from './platform-bookings.service';
import { PlatformCustomersService } from './platform-customers.service';
import { PlatformHotelCreationService } from './platform-hotel-creation.service';
import { PlatformHotelProfileService } from './platform-hotel-profile.service';
import { PlatformHotelStatusService } from './platform-hotel-status.service';
import { PlatformHotelStaffService } from './platform-hotel-staff.service';
import { PlatformHotelRoomTypesController } from './platform-hotel-room-types.controller';
import { PlatformHotelRoomTypesService } from './platform-hotel-room-types.service';
import { PlatformHotelRoomsController } from './platform-hotel-rooms.controller';
import { PlatformHotelRoomsService } from './platform-hotel-rooms.service';
import { PlatformHotelContentController } from './platform-hotel-content.controller';
import { PlatformHotelContentService } from './platform-hotel-content.service';
import { PlatformHotelsService } from './platform-hotels.service';
import { PlatformPaymentsService } from './platform-payments.service';
import { PlatformRefundsService } from './platform-refunds.service';
import { PlatformRolesService } from './platform-roles.service';

@Module({
  imports: [AuthModule],
  controllers: [
    PlatformAdminController,
    PlatformHotelRoomTypesController,
    PlatformHotelRoomsController,
    PlatformHotelContentController,
  ],
  providers: [
    PlatformAdminGuard,
    PlatformAuditLogService,
    PlatformAdminService,
    PlatformHotelsService,
    PlatformHotelCreationService,
    PlatformHotelProfileService,
    PlatformHotelStatusService,
    PlatformHotelStaffService,
    PlatformHotelRoomTypesService,
    PlatformHotelRoomsService,
    PlatformHotelContentService,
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
    PlatformHotelProfileService,
    PlatformHotelStatusService,
    PlatformHotelStaffService,
    PlatformHotelRoomTypesService,
    PlatformHotelRoomsService,
    PlatformHotelContentService,
    PlatformBookingsService,
    PlatformPaymentsService,
    PlatformRefundsService,
    PlatformCustomersService,
    PlatformRolesService,
  ],
})
export class PlatformAdminModule {}
