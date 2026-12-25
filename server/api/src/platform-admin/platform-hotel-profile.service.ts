import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { PlatformAuditLogService } from './platform-audit-log.service';
import { UpdatePlatformHotelProfileDto } from './dto/update-platform-hotel-profile.dto';

@Injectable()
export class PlatformHotelProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogService: PlatformAuditLogService,
  ) {}

  async update(hotelId: string, actorUserId: string, input: UpdatePlatformHotelProfileDto) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.hotel.findFirst({
        where: {
          id: hotelId,
          deletedAt: null,
        },
      });

      if (!existing) {
        throw new NotFoundException('Hotel not found.');
      }

      const data: Prisma.HotelUpdateInput = {};

      if (input.name !== undefined) {
        const name = input.name.trim();

        if (!name) {
          throw new BadRequestException('Hotel name cannot be empty.');
        }

        data.name = name;
      }

      if (input.nameAm !== undefined) data.nameAm = input.nameAm?.trim() || null;
      if (input.description !== undefined) data.description = input.description;
      if (input.descriptionAm !== undefined) data.descriptionAm = input.descriptionAm;

      if (input.address !== undefined) {
        if (input.address === null || !input.address.trim()) {
          throw new BadRequestException('Hotel address cannot be empty.');
        }
        data.address = input.address.trim();
      }

      if (input.city !== undefined) {
        if (input.city === null || !input.city.trim()) {
          throw new BadRequestException('Hotel city cannot be empty.');
        }
        data.city = input.city.trim();
      }

      if (input.region !== undefined) data.region = input.region?.trim() || null;

      if (input.country !== undefined) {
        data.country = input.country.trim().toUpperCase();
      }

      if (input.phone !== undefined) {
        if (input.phone === null || !input.phone.trim()) {
          throw new BadRequestException('Hotel phone cannot be empty.');
        }
        data.phone = input.phone.trim();
      }

      if (input.email !== undefined) {
        data.email = input.email?.trim().toLowerCase() || null;
      }

      if (input.checkInTime !== undefined) {
        data.checkInTime = input.checkInTime;
      }

      if (input.checkOutTime !== undefined) {
        data.checkOutTime = input.checkOutTime;
      }

      if (input.currency !== undefined) {
        data.currency = input.currency.trim().toUpperCase();
      }

      const latitude =
        input.latitude !== undefined
          ? input.latitude
          : existing.latitude === null
            ? null
            : Number(existing.latitude);

      const longitude =
        input.longitude !== undefined
          ? input.longitude
          : existing.longitude === null
            ? null
            : Number(existing.longitude);

      if ((latitude === null) !== (longitude === null)) {
        throw new BadRequestException(
          'Latitude and longitude must both be provided or both be empty.',
        );
      }

      if (input.latitude !== undefined) {
        data.latitude = input.latitude === null ? null : new Prisma.Decimal(input.latitude);
      }

      if (input.longitude !== undefined) {
        data.longitude = input.longitude === null ? null : new Prisma.Decimal(input.longitude);
      }

      const before = {
        name: existing.name,
        nameAm: existing.nameAm,
        description: existing.description,
        descriptionAm: existing.descriptionAm,
        address: existing.address,
        city: existing.city,
        region: existing.region,
        country: existing.country,
        latitude: existing.latitude?.toString() ?? null,
        longitude: existing.longitude?.toString() ?? null,
        phone: existing.phone,
        email: existing.email,
        checkInTime: existing.checkInTime,
        checkOutTime: existing.checkOutTime,
        currency: existing.currency,
      };

      const updated = await tx.hotel.update({
        where: { id: hotelId },
        data,
      });

      const after = {
        name: updated.name,
        nameAm: updated.nameAm,
        description: updated.description,
        descriptionAm: updated.descriptionAm,
        address: updated.address,
        city: updated.city,
        region: updated.region,
        country: updated.country,
        latitude: updated.latitude?.toString() ?? null,
        longitude: updated.longitude?.toString() ?? null,
        phone: updated.phone,
        email: updated.email,
        checkInTime: updated.checkInTime,
        checkOutTime: updated.checkOutTime,
        currency: updated.currency,
      };

      await this.auditLogService.record(
        {
          actorUserId,
          hotelId,
          action: 'PLATFORM_HOTEL_PROFILE_UPDATED',
          entityType: 'HOTEL',
          entityId: hotelId,
          metadata: {
            before,
            after,
          },
        },
        tx,
      );

      return updated;
    });
  }
}
