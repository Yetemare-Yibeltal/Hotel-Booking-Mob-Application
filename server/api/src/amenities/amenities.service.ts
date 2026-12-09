import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HotelRole } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHotelAmenityDto } from './dto/create-hotel-amenity.dto';
import { UpdateHotelAmenityDto } from './dto/update-hotel-amenity.dto';

@Injectable()
export class AmenitiesService {
  constructor(private readonly prisma: PrismaService) {}

  private async authorizeHotelStaff(userId: string, hotelId: string, canManage = false) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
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
      throw new ForbiddenException('Only hotel owners and managers can manage amenities.');
    }

    return membership;
  }

  async findAllForHotel(userId: string, hotelId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    const amenities = await this.prisma.amenity.findMany({
      where: {
        isActive: true,
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
      include: {
        hotels: {
          where: {
            hotelId,
          },
          select: {
            id: true,
            hotelId: true,
            amenityId: true,
            isAvailable: true,
            isIncluded: true,
            extraChargeMinor: true,
            notes: true,
            createdAt: true,
            updatedAt: true,
          },
        },
      },
    });

    return amenities.map(({ hotels, ...amenity }) => ({
      ...amenity,
      hotelAssignment: hotels[0] ?? null,
    }));
  }

  async findOneForHotel(userId: string, hotelId: string, amenityId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    const amenity = await this.prisma.amenity.findFirst({
      where: {
        id: amenityId,
        isActive: true,
      },
      include: {
        hotels: {
          where: {
            hotelId,
          },
        },
      },
    });

    if (!amenity) {
      throw new NotFoundException('Amenity not found.');
    }

    const { hotels, ...amenityData } = amenity;

    return {
      ...amenityData,
      hotelAssignment: hotels[0] ?? null,
    };
  }

  async createForHotel(userId: string, hotelId: string, input: CreateHotelAmenityDto) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    const amenity = await this.prisma.amenity.findFirst({
      where: {
        id: input.amenityId,
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    if (!amenity) {
      throw new NotFoundException('Active amenity not found in the shared catalog.');
    }

    const existing = await this.prisma.hotelAmenity.findFirst({
      where: {
        hotelId,
        amenityId: input.amenityId,
      },
      select: {
        id: true,
      },
    });

    if (existing) {
      throw new ConflictException('This amenity is already assigned to the hotel.');
    }

    const isIncluded = input.isIncluded ?? true;
    const extraChargeMinor = input.extraChargeMinor ?? null;

    this.validateCharge(isIncluded, extraChargeMinor);

    try {
      return await this.prisma.hotelAmenity.create({
        data: {
          hotelId,
          amenityId: input.amenityId,
          isAvailable: input.isAvailable ?? true,
          isIncluded,
          extraChargeMinor,
          notes: input.notes ?? null,
        },
        include: {
          amenity: true,
        },
      });
    } catch (error) {
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('This amenity is already assigned to the hotel.');
      }

      throw error;
    }
  }

  async updateForHotel(
    userId: string,
    hotelId: string,
    amenityId: string,
    input: UpdateHotelAmenityDto,
  ) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    const existing = await this.prisma.hotelAmenity.findFirst({
      where: {
        hotelId,
        amenityId,
      },
      include: {
        amenity: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('This amenity is not assigned to the hotel.');
    }

    const isIncluded = input.isIncluded ?? existing.isIncluded;
    const extraChargeMinor =
      input.extraChargeMinor !== undefined ? input.extraChargeMinor : existing.extraChargeMinor;

    this.validateCharge(isIncluded, extraChargeMinor);

    return this.prisma.hotelAmenity.update({
      where: {
        id: existing.id,
      },
      data: {
        ...(input.isAvailable !== undefined ? { isAvailable: input.isAvailable } : {}),
        ...(input.isIncluded !== undefined ? { isIncluded: input.isIncluded } : {}),
        ...(input.extraChargeMinor !== undefined
          ? { extraChargeMinor: input.extraChargeMinor }
          : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
      },
      include: {
        amenity: true,
      },
    });
  }

  async removeFromHotel(userId: string, hotelId: string, amenityId: string) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    const existing = await this.prisma.hotelAmenity.findFirst({
      where: {
        hotelId,
        amenityId,
      },
      select: {
        id: true,
      },
    });

    if (!existing) {
      throw new NotFoundException('This amenity is not assigned to the hotel.');
    }

    await this.prisma.hotelAmenity.delete({
      where: {
        id: existing.id,
      },
    });

    return {
      message: 'Amenity removed from the hotel successfully.',
    };
  }

  private validateCharge(isIncluded: boolean, extraChargeMinor: number | null) {
    if (
      extraChargeMinor !== null &&
      (!Number.isSafeInteger(extraChargeMinor) || extraChargeMinor < 0)
    ) {
      throw new BadRequestException('The additional charge must be a non-negative safe integer.');
    }

    if (isIncluded && extraChargeMinor !== null && extraChargeMinor > 0) {
      throw new BadRequestException('An included amenity cannot have an additional charge.');
    }
  }
}
