import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { AvailabilityService } from './availability.service';
import { SearchAvailabilityDto } from './dto';

@ApiTags('Availability')
@Controller('hotels/:slug/availability')
export class AvailabilityController {
  constructor(private readonly availabilityService: AvailabilityService) {}

  @Get()
  @ApiOperation({
    summary: 'Search available rooms for a hotel',
    description:
      'Checks room availability and calculates estimated prices for the requested dates, guests, and room quantity.',
  })
  @ApiParam({
    name: 'slug',
    description: 'Public hotel slug',
    example: 'grace-hotel',
  })
  @ApiQuery({
    name: 'checkInDate',
    required: true,
    example: '2027-01-15',
  })
  @ApiQuery({
    name: 'checkOutDate',
    required: true,
    example: '2027-01-18',
  })
  @ApiQuery({
    name: 'adultCount',
    required: true,
    example: 2,
  })
  @ApiQuery({
    name: 'childCount',
    required: false,
    example: 0,
  })
  @ApiQuery({
    name: 'numberOfRooms',
    required: true,
    example: 1,
  })
  async searchAvailability(@Param('slug') slug: string, @Query() query: SearchAvailabilityDto) {
    return this.availabilityService.searchHotelAvailability(slug, query);
  }
}
