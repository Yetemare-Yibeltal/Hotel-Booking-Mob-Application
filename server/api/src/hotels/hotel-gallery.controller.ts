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

import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser } from '../auth/auth.types';

import { CreateHotelGalleryImageDto } from './dto/create-hotel-gallery-image.dto';
import { UpdateHotelGalleryImageDto } from './dto/update-hotel-gallery-image.dto';
import { HotelGalleryService } from './hotel-gallery.service';

@ApiTags('Hotel Staff Gallery')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('hotels/:hotelId/staff/gallery')
export class HotelGalleryController {
  constructor(private readonly galleryService: HotelGalleryService) {}

  @Get()
  @ApiOperation({ summary: 'List hotel gallery images' })
  findAll(@CurrentUser() user: AuthUser, @Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.galleryService.findAllForHotel(user.id, hotelId);
  }

  @Post()
  @ApiOperation({ summary: 'Add an image to the hotel gallery' })
  create(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() input: CreateHotelGalleryImageDto,
  ) {
    return this.galleryService.createForHotel(user.id, hotelId, input);
  }

  @Patch(':imageId')
  @ApiOperation({ summary: 'Update a hotel gallery image' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
    @Body() input: UpdateHotelGalleryImageDto,
  ) {
    return this.galleryService.updateForHotel(user.id, hotelId, imageId, input);
  }

  @Delete(':imageId')
  @ApiOperation({ summary: 'Delete a hotel gallery image' })
  remove(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
  ) {
    return this.galleryService.removeFromHotel(user.id, hotelId, imageId);
  }
}
