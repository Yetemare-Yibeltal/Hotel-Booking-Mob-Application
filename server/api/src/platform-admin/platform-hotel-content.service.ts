import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHotelAmenityDto } from '../amenities/dto/create-hotel-amenity.dto';
import { UpdateHotelAmenityDto } from '../amenities/dto/update-hotel-amenity.dto';
import { CreateHotelGalleryImageDto } from '../hotels/dto/create-hotel-gallery-image.dto';
import { UpdateHotelGalleryImageDto } from '../hotels/dto/update-hotel-gallery-image.dto';
import { PlatformAuditLogService } from './platform-audit-log.service';

@Injectable()
export class PlatformHotelContentService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: PlatformAuditLogService,
  ) {}

  async findAmenities(hotelId: string) {
    await this.ensureHotelExists(hotelId);

    return this.prisma.amenity.findMany({
      where: { isActive: true },
      include: {
        hotels: {
          where: { hotelId },
        },
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  async addAmenity(hotelId: string, actorUserId: string, dto: CreateHotelAmenityDto) {
    await this.ensureHotelExists(hotelId);

    const amenity = await this.prisma.amenity.findFirst({
      where: { id: dto.amenityId, isActive: true },
      select: { id: true, name: true },
    });

    if (!amenity) {
      throw new NotFoundException('Active amenity not found in the shared catalog.');
    }

    this.validateAmenityCharge(dto.isIncluded, dto.extraChargeMinor);

    const existing = await this.prisma.hotelAmenity.findUnique({
      where: {
        hotelId_amenityId: {
          hotelId,
          amenityId: dto.amenityId,
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('This amenity is already assigned to the hotel.');
    }

    return this.prisma.$transaction(async (tx) => {
      const assignment = await tx.hotelAmenity.create({
        data: {
          hotelId,
          amenityId: dto.amenityId,
          isAvailable: dto.isAvailable ?? true,
          isIncluded: dto.isIncluded ?? true,
          extraChargeMinor: dto.extraChargeMinor ?? null,
          notes: dto.notes ?? null,
        },
        include: { amenity: true },
      });

      await this.auditLog.record(
        {
          actorUserId,
          hotelId,
          action: 'HOTEL_AMENITY_ADDED',
          entityType: 'HotelAmenity',
          entityId: assignment.id,
          metadata: {
            amenityId: amenity.id,
            amenityName: amenity.name,
          } as Prisma.InputJsonValue,
        },
        tx,
      );

      return assignment;
    });
  }

  async updateAmenity(
    hotelId: string,
    assignmentId: string,
    actorUserId: string,
    dto: UpdateHotelAmenityDto,
  ) {
    await this.ensureHotelExists(hotelId);

    const existing = await this.prisma.hotelAmenity.findFirst({
      where: { id: assignmentId, hotelId },
      include: { amenity: true },
    });

    if (!existing) {
      throw new NotFoundException('Hotel amenity assignment not found.');
    }

    const nextIncluded = dto.isIncluded ?? existing.isIncluded;
    const nextCharge =
      dto.extraChargeMinor !== undefined ? dto.extraChargeMinor : existing.extraChargeMinor;

    this.validateAmenityCharge(nextIncluded, nextCharge);

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.hotelAmenity.update({
        where: { id: assignmentId },
        data: {
          ...(dto.isAvailable !== undefined ? { isAvailable: dto.isAvailable } : {}),
          ...(dto.isIncluded !== undefined ? { isIncluded: dto.isIncluded } : {}),
          ...(dto.extraChargeMinor !== undefined ? { extraChargeMinor: dto.extraChargeMinor } : {}),
          ...(dto.notes !== undefined ? { notes: dto.notes } : {}),
        },
        include: { amenity: true },
      });

      await this.auditLog.record(
        {
          actorUserId,
          hotelId,
          action: 'HOTEL_AMENITY_UPDATED',
          entityType: 'HotelAmenity',
          entityId: assignmentId,
          metadata: {
            before: {
              isAvailable: existing.isAvailable,
              isIncluded: existing.isIncluded,
              extraChargeMinor: existing.extraChargeMinor,
              notes: existing.notes,
            },
            after: {
              isAvailable: updated.isAvailable,
              isIncluded: updated.isIncluded,
              extraChargeMinor: updated.extraChargeMinor,
              notes: updated.notes,
            },
          } as Prisma.InputJsonValue,
        },
        tx,
      );

      return updated;
    });
  }

  async removeAmenity(hotelId: string, assignmentId: string, actorUserId: string) {
    await this.ensureHotelExists(hotelId);

    const existing = await this.prisma.hotelAmenity.findFirst({
      where: { id: assignmentId, hotelId },
      include: { amenity: true },
    });

    if (!existing) {
      throw new NotFoundException('Hotel amenity assignment not found.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.hotelAmenity.delete({
        where: { id: assignmentId },
      });

      await this.auditLog.record(
        {
          actorUserId,
          hotelId,
          action: 'HOTEL_AMENITY_REMOVED',
          entityType: 'HotelAmenity',
          entityId: assignmentId,
          metadata: {
            amenityId: existing.amenityId,
            amenityName: existing.amenity.name,
          } as Prisma.InputJsonValue,
        },
        tx,
      );
    });

    return { success: true };
  }

  async findGallery(hotelId: string) {
    await this.ensureHotelExists(hotelId);

    return this.prisma.hotelGalleryImage.findMany({
      where: { hotelId },
      orderBy: [{ isCover: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }

  async addGalleryImage(hotelId: string, actorUserId: string, dto: CreateHotelGalleryImageDto) {
    await this.ensureHotelExists(hotelId);

    return this.prisma.$transaction(async (tx) => {
      if (dto.isCover) {
        await tx.hotelGalleryImage.updateMany({
          where: { hotelId, isCover: true },
          data: { isCover: false },
        });
      }

      const image = await tx.hotelGalleryImage.create({
        data: {
          hotelId,
          imageUrl: dto.imageUrl,
          altText: dto.altText ?? null,
          caption: dto.caption ?? null,
          isCover: dto.isCover ?? false,
          sortOrder: dto.sortOrder ?? 0,
        },
      });

      await this.auditLog.record(
        {
          actorUserId,
          hotelId,
          action: 'HOTEL_GALLERY_IMAGE_ADDED',
          entityType: 'HotelGalleryImage',
          entityId: image.id,
          metadata: {
            imageUrl: image.imageUrl,
            isCover: image.isCover,
          } as Prisma.InputJsonValue,
        },
        tx,
      );

      return image;
    });
  }

  async updateGalleryImage(
    hotelId: string,
    imageId: string,
    actorUserId: string,
    dto: UpdateHotelGalleryImageDto,
  ) {
    await this.ensureHotelExists(hotelId);

    const existing = await this.prisma.hotelGalleryImage.findFirst({
      where: { id: imageId, hotelId },
    });

    if (!existing) {
      throw new NotFoundException('Gallery image not found for this hotel.');
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.isCover === true) {
        await tx.hotelGalleryImage.updateMany({
          where: { hotelId, isCover: true, id: { not: imageId } },
          data: { isCover: false },
        });
      }

      const updated = await tx.hotelGalleryImage.update({
        where: { id: imageId },
        data: {
          ...(dto.imageUrl !== undefined ? { imageUrl: dto.imageUrl } : {}),
          ...(dto.altText !== undefined ? { altText: dto.altText } : {}),
          ...(dto.caption !== undefined ? { caption: dto.caption } : {}),
          ...(dto.isCover !== undefined ? { isCover: dto.isCover } : {}),
          ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        },
      });

      await this.auditLog.record(
        {
          actorUserId,
          hotelId,
          action: 'HOTEL_GALLERY_IMAGE_UPDATED',
          entityType: 'HotelGalleryImage',
          entityId: imageId,
          metadata: {
            before: {
              imageUrl: existing.imageUrl,
              altText: existing.altText,
              caption: existing.caption,
              isCover: existing.isCover,
              sortOrder: existing.sortOrder,
            },
            after: {
              imageUrl: updated.imageUrl,
              altText: updated.altText,
              caption: updated.caption,
              isCover: updated.isCover,
              sortOrder: updated.sortOrder,
            },
          } as Prisma.InputJsonValue,
        },
        tx,
      );

      return updated;
    });
  }

  async removeGalleryImage(hotelId: string, imageId: string, actorUserId: string) {
    await this.ensureHotelExists(hotelId);

    const existing = await this.prisma.hotelGalleryImage.findFirst({
      where: { id: imageId, hotelId },
    });

    if (!existing) {
      throw new NotFoundException('Gallery image not found for this hotel.');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.hotelGalleryImage.delete({
        where: { id: imageId },
      });

      await this.auditLog.record(
        {
          actorUserId,
          hotelId,
          action: 'HOTEL_GALLERY_IMAGE_REMOVED',
          entityType: 'HotelGalleryImage',
          entityId: imageId,
          metadata: {
            imageUrl: existing.imageUrl,
            caption: existing.caption,
          } as Prisma.InputJsonValue,
        },
        tx,
      );
    });

    return { success: true };
  }

  private async ensureHotelExists(hotelId: string) {
    const hotel = await this.prisma.hotel.findFirst({
      where: { id: hotelId, deletedAt: null },
      select: { id: true },
    });

    if (!hotel) {
      throw new NotFoundException('Hotel not found.');
    }

    return hotel;
  }

  private validateAmenityCharge(isIncluded?: boolean, extraChargeMinor?: number | null) {
    if (
      extraChargeMinor !== undefined &&
      extraChargeMinor !== null &&
      (!Number.isSafeInteger(extraChargeMinor) || extraChargeMinor < 0)
    ) {
      throw new BadRequestException('Amenity charge must be a non-negative safe integer.');
    }

    if (isIncluded === true && extraChargeMinor != null && extraChargeMinor > 0) {
      throw new BadRequestException('An included amenity cannot have an additional charge.');
    }
  }
}
