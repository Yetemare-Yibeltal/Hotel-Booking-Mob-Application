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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateHotelAmenityDto } from '../amenities/dto/create-hotel-amenity.dto';
import { UpdateHotelAmenityDto } from '../amenities/dto/update-hotel-amenity.dto';
import { CreateHotelGalleryImageDto } from '../hotels/dto/create-hotel-gallery-image.dto';
import { UpdateHotelGalleryImageDto } from '../hotels/dto/update-hotel-gallery-image.dto';
import { PlatformAdminGuard } from './platform-admin.guard';
import { PlatformHotelContentService } from './platform-hotel-content.service';

@ApiTags('Platform Hotel Content')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PlatformAdminGuard)
@Controller('platform/admin/hotels/:hotelId')
export class PlatformHotelContentController {
  constructor(private readonly contentService: PlatformHotelContentService) {}

  @Get('amenities')
  @ApiOperation({ summary: 'List amenity catalog and hotel assignments' })
  findAmenities(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.contentService.findAmenities(hotelId);
  }

  @Post('amenities')
  @ApiOperation({ summary: 'Assign an amenity to a hotel' })
  addAmenity(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateHotelAmenityDto,
  ) {
    return this.contentService.addAmenity(hotelId, user.id, dto);
  }

  @Patch('amenities/:assignmentId')
  @ApiOperation({ summary: 'Update a hotel amenity assignment' })
  updateAmenity(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateHotelAmenityDto,
  ) {
    return this.contentService.updateAmenity(hotelId, assignmentId, user.id, dto);
  }

  @Delete('amenities/:assignmentId')
  @ApiOperation({ summary: 'Remove an amenity from a hotel' })
  removeAmenity(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('assignmentId', ParseUUIDPipe) assignmentId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.contentService.removeAmenity(hotelId, assignmentId, user.id);
  }

  @Get('gallery')
  @ApiOperation({ summary: 'List hotel gallery images' })
  findGallery(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.contentService.findGallery(hotelId);
  }

  @Post('gallery')
  @ApiOperation({ summary: 'Add an image to the hotel gallery' })
  addGalleryImage(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateHotelGalleryImageDto,
  ) {
    return this.contentService.addGalleryImage(hotelId, user.id, dto);
  }

  @Patch('gallery/:imageId')
  @ApiOperation({ summary: 'Update a hotel gallery image' })
  updateGalleryImage(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateHotelGalleryImageDto,
  ) {
    return this.contentService.updateGalleryImage(hotelId, imageId, user.id, dto);
  }

  @Delete('gallery/:imageId')
  @ApiOperation({ summary: 'Remove an image from the hotel gallery' })
  removeGalleryImage(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.contentService.removeGalleryImage(hotelId, imageId, user.id);
  }
}
