import { HousekeepingModule } from './housekeeping/housekeeping.module';
import { MaintenanceModule } from './maintenance/maintenance.module';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';

import { AuthModule } from './auth/auth.module';
import { BookingsModule } from './bookings/bookings.module';
import { validateEnv } from './config/env.validation';
import { HealthModule } from './health/health.module';
import { HotelsModule } from './hotels/hotels.module';
import { PrismaModule } from './prisma/prisma.module';
import { PaymentsModule } from './payments/payments.module';
import { RefundsModule } from './refunds/refunds.module';
import { RoomTypesModule } from './room-types/room-types.module';
import { RoomsModule } from './rooms/rooms.module';
import { RoomAssignmentsModule } from './room-assignments/room-assignments.module';
import { AmenitiesModule } from './amenities/amenities.module';
import { AvailabilityModule } from './availability/availability.module';
import { StaffModule } from './staff/staff.module';

@Module({
  imports: [
    HousekeepingModule,
    MaintenanceModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
      validate: validateEnv,
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 100 }]),
    PrismaModule,
    AuthModule,
    HotelsModule,
    BookingsModule,
    PaymentsModule,
    RefundsModule,
    RoomTypesModule,
    RoomsModule,
    RoomAssignmentsModule,
    AmenitiesModule,
    AvailabilityModule,
    StaffModule,
    HealthModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
