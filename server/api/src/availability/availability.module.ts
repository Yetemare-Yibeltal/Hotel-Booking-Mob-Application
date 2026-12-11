import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AvailabilityController } from './availability.controller';
import { AvailabilityService } from './availability.service';
import { AvailabilitySearchService } from './availability-search.service';
import { InventoryService } from './inventory.service';

@Module({
  imports: [PrismaModule],
  controllers: [AvailabilityController],
  providers: [AvailabilityService, AvailabilitySearchService, InventoryService],
  exports: [AvailabilityService, AvailabilitySearchService, InventoryService],
})
export class AvailabilityModule {}
