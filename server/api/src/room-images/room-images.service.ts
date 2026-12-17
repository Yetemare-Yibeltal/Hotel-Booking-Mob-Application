import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HotelRole } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { CloudinaryService, BufferedImageFile } from '../integrations/storage/cloudinary.service';

@Injectable()
export class RoomImagesService {
  private readonly maximumImagesPerRoomType = 10;

  constructor(
    private readonly prisma: PrismaService,
    private readonly cloudinary: CloudinaryService,
  ) {}

  private async authorizeHotel(userId: string, hotelId: string, canManage = false) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        role: {
          in: canManage
            ? [HotelRole.HOTEL_OWNER, HotelRole.HOTEL_MANAGER]
            : [
                HotelRole.HOTEL_OWNER,
                HotelRole.HOTEL_MANAGER,
                HotelRole.RECEPTIONIST,
              ],
        },
      },
      select: { id: true },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have permission to manage images for this hotel.');
    }
  }

  private async findRoomType(hotelId: string, roomTypeId: string) {
    const roomType = await this.prisma.roomType.findFirst({
      where: {
        id: roomTypeId,
        hotelId,
      },
      select: {
        id: true,
        hotelId: true,
      },
    });

    if (!roomType) {
      throw new NotFoundException('Room type not found for this hotel.');
    }

    return roomType;
  }

  async findAll(userId: string, hotelId: string, roomTypeId: string) {
    await this.authorizeHotel(userId, hotelId);
    await this.findRoomType(hotelId, roomTypeId);

    return this.prisma.roomTypeImage.findMany({
      where: {
        hotelId,
        roomTypeId,
      },
      orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async upload(
    userId: string,
    hotelId: string,
    roomTypeId: string,
    file: BufferedImageFile,
    altText?: string,
  ) {
    await this.authorizeHotel(userId, hotelId, true);
    await this.findRoomType(hotelId, roomTypeId);

    if (!file) {
      throw new BadRequestException('Please select an image to upload.');
    }

    const normalizedAltText = altText?.trim() || null;

    if (normalizedAltText && normalizedAltText.length > 300) {
      throw new BadRequestException('Image alt text cannot exceed 300 characters.');
    }

    const uploadState: { asset: Awaited<ReturnType<CloudinaryService['uploadImage']>> | null } = { asset: null };

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          // Serialize uploads for this room type across concurrent requests.
          await tx.$queryRaw`
            SELECT pg_advisory_xact_lock(hashtext(${roomTypeId}))
          `;

          const existingCount = await tx.roomTypeImage.count({
            where: {
              hotelId,
              roomTypeId,
            },
          });

          if (existingCount >= this.maximumImagesPerRoomType) {
            throw new BadRequestException(
              `A room type cannot have more than ${this.maximumImagesPerRoomType} images.`,
            );
          }

          const asset = await this.cloudinary.uploadImage(
            file,
            `hotel-platform/hotels/${hotelId}/room-types/${roomTypeId}`,
          );
          uploadState.asset = asset;

          return tx.roomTypeImage.create({
            data: {
              hotelId,
              roomTypeId,
              imageUrl: asset.secureUrl,
              publicId: asset.publicId,
              altText: normalizedAltText,
              sortOrder: existingCount,
              isPrimary: existingCount === 0,
            },
          });
        },
        {
          maxWait: 10000,
          timeout: 30000,
        },
      );
    } catch (error) {
      if (uploadState.asset) {
        try {
          await this.cloudinary.deleteImage(uploadState.asset.publicId);
        } catch (cleanupError) {
          console.error(
            'Room image upload rollback failed. Cloudinary cleanup is required:',
            {
              publicId: uploadState.asset.publicId,
              cleanupError,
            },
          );
        }
      }

      throw error;
    }
  }

  async setPrimary(userId: string, hotelId: string, roomTypeId: string, imageId: string) {
    await this.authorizeHotel(userId, hotelId, true);
    await this.findRoomType(hotelId, roomTypeId);

    const image = await this.prisma.roomTypeImage.findFirst({
      where: {
        id: imageId,
        hotelId,
        roomTypeId,
      },
      select: { id: true },
    });

    if (!image) {
      throw new NotFoundException('Room type image not found.');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.roomTypeImage.updateMany({
        where: {
          hotelId,
          roomTypeId,
        },
        data: {
          isPrimary: false,
        },
      });

      return tx.roomTypeImage.update({
        where: { id: imageId },
        data: { isPrimary: true },
      });
    });
  }

  async remove(userId: string, hotelId: string, roomTypeId: string, imageId: string) {
    await this.authorizeHotel(userId, hotelId, true);
    await this.findRoomType(hotelId, roomTypeId);

    const image = await this.prisma.roomTypeImage.findFirst({
      where: {
        id: imageId,
        hotelId,
        roomTypeId,
      },
    });

    if (!image) {
      throw new NotFoundException('Room type image not found.');
    }

    // Delete the database record and maintain the primary-image invariant
    // in one transaction before removing the external Cloudinary asset.
    await this.prisma.$transaction(async (tx) => {
      await tx.roomTypeImage.delete({
        where: { id: image.id },
      });

      if (image.isPrimary) {
        const nextImage = await tx.roomTypeImage.findFirst({
          where: {
            hotelId,
            roomTypeId,
          },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          select: { id: true },
        });

        if (nextImage) {
          await tx.roomTypeImage.update({
            where: { id: nextImage.id },
            data: { isPrimary: true },
          });
        }
      }
    });

    try {
      await this.cloudinary.deleteImage(image.publicId);
    } catch {
      return {
        success: true,
        message: 'Image record deleted. External image cleanup is pending.',
        cleanupPending: true,
      };
    }

    return {
      success: true,
      message: 'Room type image deleted successfully.',
      cleanupPending: false,
    };
  }
}
