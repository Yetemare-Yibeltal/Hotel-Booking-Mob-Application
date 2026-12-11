import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

import { HotelRole, Prisma } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHotelGalleryImageDto } from './dto/create-hotel-gallery-image.dto';
import { UpdateHotelGalleryImageDto } from './dto/update-hotel-gallery-image.dto';

@Injectable()
export class HotelGalleryService {
  constructor(private readonly prisma: PrismaService) {}

  private async authorizeHotelStaff(userId: string, hotelId: string, canManage = false) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        hotel: {
          deletedAt: null,
        },
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have access to this hotel.');
    }

    if (
      canManage &&
      membership.role !== HotelRole.HOTEL_OWNER &&
      membership.role !== HotelRole.HOTEL_MANAGER
    ) {
      throw new ForbiddenException('Only hotel owners and managers can manage gallery images.');
    }

    return membership;
  }

  async findAllForHotel(userId: string, hotelId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    return this.prisma.hotelGalleryImage.findMany({
      where: { hotelId },
      orderBy: [{ isCover: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async createForHotel(userId: string, hotelId: string, input: CreateHotelGalleryImageDto) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    const data = {
      hotelId,
      imageUrl: input.imageUrl.trim(),
      altText: input.altText?.trim() || null,
      caption: input.caption?.trim() || null,
      isCover: input.isCover ?? false,
      sortOrder: input.sortOrder ?? 0,
    };

    if (!data.isCover) {
      return this.prisma.hotelGalleryImage.create({ data });
    }

    return this.prisma.$transaction(
      async (tx) => {
        await tx.hotelGalleryImage.updateMany({
          where: { hotelId, isCover: true },
          data: { isCover: false },
        });

        return tx.hotelGalleryImage.create({ data });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }

  async updateForHotel(
    userId: string,
    hotelId: string,
    imageId: string,
    input: UpdateHotelGalleryImageDto,
  ) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    const existing = await this.prisma.hotelGalleryImage.findFirst({
      where: { id: imageId, hotelId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Gallery image not found.');
    }

    const data: Prisma.HotelGalleryImageUpdateInput = {
      ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl.trim() } : {}),
      ...(input.altText !== undefined ? { altText: input.altText?.trim() || null } : {}),
      ...(input.caption !== undefined ? { caption: input.caption?.trim() || null } : {}),
      ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      ...(input.isCover !== undefined ? { isCover: input.isCover } : {}),
    };

    if (input.isCover === true) {
      return this.prisma.$transaction(
        async (tx) => {
          await tx.hotelGalleryImage.updateMany({
            where: {
              hotelId,
              isCover: true,
              id: { not: imageId },
            },
            data: { isCover: false },
          });

          return tx.hotelGalleryImage.update({
            where: { id: imageId },
            data,
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    }

    return this.prisma.hotelGalleryImage.update({
      where: { id: imageId },
      data,
    });
  }

  async removeFromHotel(userId: string, hotelId: string, imageId: string) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    const existing = await this.prisma.hotelGalleryImage.findFirst({
      where: { id: imageId, hotelId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Gallery image not found.');
    }

    await this.prisma.hotelGalleryImage.delete({
      where: { id: imageId },
    });

    return {
      message: 'Gallery image deleted successfully.',
    };
  }
}
