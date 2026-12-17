import {
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Body,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';

import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BufferedImageFile } from '../integrations/storage/cloudinary.service';
import { RoomImagesService } from './room-images.service';

@ApiTags('Hotel Staff Room Type Images')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('hotels/:hotelId/staff/room-types/:roomTypeId/images')
export class RoomImagesController {
  constructor(private readonly roomImagesService: RoomImagesService) {}

  @Get()
  @ApiOperation({
    summary: 'List images belonging to a hotel room type',
  })
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomTypeId', ParseUUIDPipe) roomTypeId: string,
  ) {
    return this.roomImagesService.findAll(user.id, hotelId, roomTypeId);
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 5 * 1024 * 1024,
        files: 1,
      },
      fileFilter: (_request, file, callback) => {
        const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

        if (!allowedTypes.includes(file.mimetype)) {
          callback(new Error('Only JPEG, PNG, WebP and AVIF images are allowed.'), false);
          return;
        }

        callback(null, true);
      },
    }),
  )
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
        },
        altText: {
          type: 'string',
          maxLength: 300,
        },
      },
      required: ['file'],
    },
  })
  @ApiOperation({
    summary: 'Upload an image for a hotel room type',
  })
  upload(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomTypeId', ParseUUIDPipe) roomTypeId: string,
    @UploadedFile() file: BufferedImageFile,
    @Body('altText') altText?: string,
  ) {
    return this.roomImagesService.upload(user.id, hotelId, roomTypeId, file, altText);
  }

  @Patch(':imageId/primary')
  @ApiOperation({
    summary: 'Set a room type image as the primary image',
  })
  setPrimary(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomTypeId', ParseUUIDPipe) roomTypeId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
  ) {
    return this.roomImagesService.setPrimary(user.id, hotelId, roomTypeId, imageId);
  }

  @Delete(':imageId')
  @ApiOperation({
    summary: 'Delete a room type image',
  })
  remove(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomTypeId', ParseUUIDPipe) roomTypeId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
  ) {
    return this.roomImagesService.remove(user.id, hotelId, roomTypeId, imageId);
  }
}
