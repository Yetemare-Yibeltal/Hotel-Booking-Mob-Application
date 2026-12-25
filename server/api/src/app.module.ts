import { Module } from '@nestjs/common';
import { NotificationsModule } from './notifications/notifications.module';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { AmenitiesModule } from './amenities/amenities.module';
import { AuthModule } from './auth/auth.module';
import { AvailabilityModule } from './availability/availability.module';
import { BookingsModule } from './bookings/bookings.module';
import { validateEnv } from './config/env.validation';
import { HealthModule } from './health/health.module';
import { HotelsModule } from './hotels/hotels.module';
import { HotelPaymentAccountsModule } from './hotel-payment-accounts/hotel-payment-accounts.module';
import { HousekeepingModule } from './housekeeping/housekeeping.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { PaymentsModule } from './payments/payments.module';
import { PlatformAdminModule } from './platform-admin/platform-admin.module';
import { PrismaModule } from './prisma/prisma.module';
import { RefundsModule } from './refunds/refunds.module';
import { ReviewsModule } from './reviews/reviews.module';
import { RoomAssignmentsModule } from './room-assignments/room-assignments.module';
import { RoomsModule } from './rooms/rooms.module';
import { RoomTypesModule } from './room-types/room-types.module';
import { RoomImagesModule } from './room-images/room-images.module';
import { SeasonalRatesModule } from './seasonal-rates/seasonal-rates.module';
import { SpacesModule } from './spaces/spaces.module';
import { SupportModule } from './support/support.module';
import { StaffModule } from './staff/staff.module';
import { StorageModule } from './integrations/storage/storage.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnv,
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    StorageModule,
    PlatformAdminModule,
    HotelsModule,
    HotelPaymentAccountsModule,
    BookingsModule,
    PaymentsModule,
    RefundsModule,
    ReviewsModule,
    RoomTypesModule,
    RoomImagesModule,
    RoomsModule,
    RoomAssignmentsModule,
    AmenitiesModule,
    AvailabilityModule,
    StaffModule,
    HousekeepingModule,
    MaintenanceModule,
    SeasonalRatesModule,
    SpacesModule,
    SupportModule,
    NotificationsModule,
    HealthModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
