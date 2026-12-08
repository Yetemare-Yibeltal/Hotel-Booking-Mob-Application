import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HotelRole } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateRoomTypeInput {
  name: string;
  nameAm?: string | null;
  description?: string | null;
  descriptionAm?: string | null;
  basePriceMinor: number;
  currency?: string;
  maxAdults: number;
  maxChildren?: number;
  bedConfig?: string | null;
  sizeSqm?: number | null;
}

export interface UpdateRoomTypeInput {
  name?: string;
  nameAm?: string | null;
  description?: string | null;
  descriptionAm?: string | null;
  basePriceMinor?: number;
  currency?: string;
  maxAdults?: number;
  maxChildren?: number;
  bedConfig?: string | null;
  sizeSqm?: number | null;
  isActive?: boolean;
}

@Injectable()
export class RoomTypesService {
  constructor(private readonly prisma: PrismaService) {}

  private async authorizeHotelStaff(userId: string, hotelId: string, canManage = false) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        ...(canManage
          ? {
              role: {
                in: [HotelRole.HOTEL_OWNER, HotelRole.HOTEL_MANAGER],
              },
            }
          : {}),
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You do not have permission to access room types for this hotel.',
      );
    }

    return membership;
  }

  private validateInput(input: CreateRoomTypeInput | UpdateRoomTypeInput) {
    if ('name' in input && input.name !== undefined) {
      if (!input.name.trim()) {
        throw new BadRequestException('Room type name cannot be empty.');
      }

      if (input.name.trim().length > 100) {
        throw new BadRequestException('Room type name cannot exceed 100 characters.');
      }
    }

    if (
      'basePriceMinor' in input &&
      input.basePriceMinor !== undefined &&
      (!Number.isSafeInteger(input.basePriceMinor) || input.basePriceMinor < 0)
    ) {
      throw new BadRequestException(
        'Base price must be a non-negative integer in minor currency units.',
      );
    }

    if (
      'maxAdults' in input &&
      input.maxAdults !== undefined &&
      (!Number.isInteger(input.maxAdults) || input.maxAdults < 1)
    ) {
      throw new BadRequestException('Maximum adults must be at least 1.');
    }

    if (
      'maxChildren' in input &&
      input.maxChildren !== undefined &&
      (!Number.isInteger(input.maxChildren) || input.maxChildren < 0)
    ) {
      throw new BadRequestException('Maximum children cannot be negative.');
    }

    if (
      'sizeSqm' in input &&
      input.sizeSqm !== undefined &&
      input.sizeSqm !== null &&
      (!Number.isInteger(input.sizeSqm) || input.sizeSqm <= 0)
    ) {
      throw new BadRequestException('Room size must be a positive whole number of square metres.');
    }

    if (
      'currency' in input &&
      input.currency !== undefined &&
      !/^[A-Za-z]{3}$/.test(input.currency)
    ) {
      throw new BadRequestException('Currency must be a valid three-letter currency code.');
    }

    for (const field of ['nameAm', 'description', 'descriptionAm', 'bedConfig'] as const) {
      const value = input[field];

      if (typeof value === 'string' && value.length > 2000) {
        throw new BadRequestException(`${field} cannot exceed 2000 characters.`);
      }
    }
  }

  async findAllForHotel(userId: string, hotelId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    return this.prisma.roomType.findMany({
      where: { hotelId },
      include: {
        _count: {
          select: {
            rooms: true,
            bookings: true,
          },
        },
      },
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });
  }

  async findOneForHotel(userId: string, hotelId: string, roomTypeId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    const roomType = await this.prisma.roomType.findFirst({
      where: {
        id: roomTypeId,
        hotelId,
      },
      include: {
        _count: {
          select: {
            rooms: true,
            bookings: true,
          },
        },
      },
    });

    if (!roomType) {
      throw new NotFoundException('Room type not found for this hotel.');
    }

    return roomType;
  }

  async createForHotel(userId: string, hotelId: string, input: CreateRoomTypeInput) {
    await this.authorizeHotelStaff(userId, hotelId, true);
    this.validateInput(input);

    const name = input.name.trim();

    const existing = await this.prisma.roomType.findFirst({
      where: {
        hotelId,
        name: {
          equals: name,
          mode: 'insensitive',
        },
      },
      select: { id: true },
    });

    if (existing) {
      throw new ConflictException('A room type with this name already exists in this hotel.');
    }

    return this.prisma.roomType.create({
      data: {
        hotelId,
        name,
        nameAm: input.nameAm?.trim() || null,
        description: input.description?.trim() || null,
        descriptionAm: input.descriptionAm?.trim() || null,
        basePriceMinor: input.basePriceMinor,
        currency: (input.currency || 'ETB').toUpperCase(),
        maxAdults: input.maxAdults,
        maxChildren: input.maxChildren ?? 0,
        bedConfig: input.bedConfig?.trim() || null,
        sizeSqm: input.sizeSqm ?? null,
      },
      include: {
        _count: {
          select: {
            rooms: true,
            bookings: true,
          },
        },
      },
    });
  }

  async updateForHotel(
    userId: string,
    hotelId: string,
    roomTypeId: string,
    input: UpdateRoomTypeInput,
  ) {
    await this.authorizeHotelStaff(userId, hotelId, true);
    this.validateInput(input);

    const existing = await this.prisma.roomType.findFirst({
      where: {
        id: roomTypeId,
        hotelId,
      },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Room type not found for this hotel.');
    }

    if (input.name !== undefined) {
      const normalizedName = input.name.trim();

      const duplicate = await this.prisma.roomType.findFirst({
        where: {
          hotelId,
          id: { not: roomTypeId },
          name: {
            equals: normalizedName,
            mode: 'insensitive',
          },
        },
        select: { id: true },
      });

      if (duplicate) {
        throw new ConflictException(
          'Another room type with this name already exists in this hotel.',
        );
      }
    }

    const data = {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.nameAm !== undefined ? { nameAm: input.nameAm?.trim() || null } : {}),
      ...(input.description !== undefined
        ? { description: input.description?.trim() || null }
        : {}),
      ...(input.descriptionAm !== undefined
        ? { descriptionAm: input.descriptionAm?.trim() || null }
        : {}),
      ...(input.basePriceMinor !== undefined ? { basePriceMinor: input.basePriceMinor } : {}),
      ...(input.currency !== undefined ? { currency: input.currency.toUpperCase() } : {}),
      ...(input.maxAdults !== undefined ? { maxAdults: input.maxAdults } : {}),
      ...(input.maxChildren !== undefined ? { maxChildren: input.maxChildren } : {}),
      ...(input.bedConfig !== undefined ? { bedConfig: input.bedConfig?.trim() || null } : {}),
      ...(input.sizeSqm !== undefined ? { sizeSqm: input.sizeSqm } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    };

    return this.prisma.roomType.update({
      where: { id: roomTypeId },
      data,
      include: {
        _count: {
          select: {
            rooms: true,
            bookings: true,
          },
        },
      },
    });
  }

  async deactivateForHotel(userId: string, hotelId: string, roomTypeId: string) {
    return this.updateForHotel(userId, hotelId, roomTypeId, { isActive: false });
  }

  async activateForHotel(userId: string, hotelId: string, roomTypeId: string) {
    return this.updateForHotel(userId, hotelId, roomTypeId, { isActive: true });
  }
}
