import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { HotelsController } from './hotels.controller';
import { HotelsService } from './hotels.service';
import { HotelDashboardService } from './hotel-dashboard.service';
import { HotelGalleryController } from './hotel-gallery.controller';
import { HotelGalleryService } from './hotel-gallery.service';

@Module({
  imports: [AuthModule],
  controllers: [
    HotelsController,
    HotelGalleryController,
  ],
  providers: [
    HotelsService,
    HotelDashboardService,
    HotelGalleryService,
  ],
  exports: [
    HotelsService,
    HotelDashboardService,
    HotelGalleryService,
  ],
})
export class HotelsModule {}
