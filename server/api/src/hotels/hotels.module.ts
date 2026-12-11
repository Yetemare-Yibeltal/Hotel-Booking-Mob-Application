import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { HotelsController } from './hotels.controller';
import { HotelsService } from './hotels.service';
import { HotelDashboardService } from './hotel-dashboard.service';

@Module({
  imports: [AuthModule],
  controllers: [HotelsController],
  providers: [HotelsService, HotelDashboardService],
  exports: [HotelsService, HotelDashboardService],
})
export class HotelsModule {}
