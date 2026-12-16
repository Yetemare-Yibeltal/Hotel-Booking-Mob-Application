import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module';
import { PlatformAdminController } from './platform-admin.controller';
import { PlatformAdminGuard } from './platform-admin.guard';
import { PlatformAdminService } from './platform-admin.service';
import { PlatformBookingsService } from './platform-bookings.service';
import { PlatformHotelsService } from './platform-hotels.service';

@Module({
  imports: [AuthModule],
  controllers: [PlatformAdminController],
  providers: [
    PlatformAdminGuard,
    PlatformAdminService,
    PlatformHotelsService,
    PlatformBookingsService,
  ],
  exports: [PlatformAdminService, PlatformHotelsService, PlatformBookingsService],
})
export class PlatformAdminModule {}
