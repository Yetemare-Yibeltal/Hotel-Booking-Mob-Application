import {
  BadRequestException,
  PayloadTooLargeException,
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

function hasValidImageSignature(file: BufferedImageFile): boolean {
  if (!file?.buffer || !Buffer.isBuffer(file.buffer)) {
    return false;
  }

  const buffer = file.buffer;

  if (file.mimetype === 'image/jpeg') {
    return buffer.length >= 3 &&
      buffer[0] === 0xff &&
      buffer[1] === 0xd8 &&
      buffer[2] === 0xff;
  }

  if (file.mimetype === 'image/png') {
    return buffer.length >= 8 &&
      buffer.subarray(0, 8).equals(
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      );
  }

  if (file.mimetype === 'image/webp') {
    return buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP';
  }

  if (file.mimetype === 'image/avif') {
    if (
      buffer.length < 16 ||
      buffer.toString('ascii', 4, 8) !== 'ftyp'
    ) {
      return false;
    }

    const boxSize = buffer.readUInt32BE(0);
    const boxEnd = Math.min(
      buffer.length,
      boxSize >= 16 ? boxSize : buffer.length,
    );

    const brands: string[] = [];

    brands.push(buffer.toString('ascii', 8, 12));

    for (let offset = 16; offset + 4 <= boxEnd; offset += 4) {
      brands.push(buffer.toString('ascii', offset, offset + 4));
    }

    return brands.some((brand) => brand === 'avif' || brand === 'avis');
  }

  return false;
}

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
          callback(new BadRequestException('Only JPEG, PNG, WebP and AVIF images are allowed.'), false);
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
    if (!file) {
      throw new BadRequestException('Please select an image to upload.');
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new PayloadTooLargeException('Image size must not exceed 5 MB.');
    }

    if (!hasValidImageSignature(file)) {
      throw new BadRequestException(
        'The uploaded file content does not match a supported JPEG, PNG, WebP or AVIF image.',
      );
    }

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
