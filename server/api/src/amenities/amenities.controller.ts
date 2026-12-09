
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthUser } from '../auth/interfaces/auth-user.interface';
import { CreateHotelAmenityDto } from './dto/create-hotel-amenity.dto';
import { UpdateHotelAmenityDto } from './dto/update-hotel-amenity.dto';
import { AmenitiesService } from './amenities.service';

@ApiTags('Hotel Staff Amenities')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('hotels/:hotelId/staff/amenities')
export class AmenitiesController {
  constructor(private readonly amenitiesService: AmenitiesService) {}

  @Get()
  @ApiOperation({
    summary: 'List active amenities and their hotel assignments',
  })
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
  ) {
    return this.amenitiesService.findAllForHotel(user.id, hotelId);
  }

  @Get(':amenityId')
  @ApiOperation({
    summary: 'Get one amenity and its hotel assignment',
  })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('amenityId', ParseUUIDPipe) amenityId: string,
  ) {
    return this.amenitiesService.findOneForHotel(
      user.id,
      hotelId,
      amenityId,
    );
  }

  @Post()
  @ApiOperation({
    summary: 'Assign an existing catalog amenity to a hotel',
  })
  create(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() input: CreateHotelAmenityDto,
  ) {
    return this.amenitiesService.createForHotel(
      user.id,
      hotelId,
      input,
    );
  }

  @Patch(':amenityId')
  @ApiOperation({
    summary: 'Update a hotel amenity assignment',
  })
  update(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('amenityId', ParseUUIDPipe) amenityId: string,
    @Body() input: UpdateHotelAmenityDto,
  ) {
    return this.amenitiesService.updateForHotel(
      user.id,
      hotelId,
      amenityId,
      input,
    );
  }

  @Delete(':amenityId')
  @ApiOperation({
    summary: 'Remove an amenity assignment from a hotel',
  })
  remove(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('amenityId', ParseUUIDPipe) amenityId: string,
  ) {
    return this.amenitiesService.removeFromHotel(
      user.id,
      hotelId,
      amenityId,
    );
  }
}
