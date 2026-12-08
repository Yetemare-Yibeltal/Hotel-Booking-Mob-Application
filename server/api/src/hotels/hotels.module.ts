import { Module } from '@nestjs/common';
import { HotelsController } from './hotels.controller';
import { HotelsService } from './hotels.service';
import { HotelDashboardService } from './hotel-dashboard.service';

@Module({
  controllers: [HotelsController],
  providers: [HotelsService, HotelDashboardService],
  exports: [HotelsService, HotelDashboardService],
})
export class HotelsModule {}
