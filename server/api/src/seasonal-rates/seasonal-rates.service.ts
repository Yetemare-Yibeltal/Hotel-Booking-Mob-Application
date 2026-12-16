import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HotelRole, Prisma } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateSeasonalRateInput {
  roomTypeId: string;
  name: string;
  startDate: string;
  endDate: string;
  pricePerNightMinor: number;
}

export interface UpdateSeasonalRateInput {
  roomTypeId?: string;
  name?: string;
  startDate?: string;
  endDate?: string;
  pricePerNightMinor?: number;
  isActive?: boolean;
}

@Injectable()
export class SeasonalRatesService {
  constructor(private readonly prisma: PrismaService) {}

  private async authorizeHotelStaff(
    userId: string,
    hotelId: string,
    canManage = false,
  ) {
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
      select: { id: true, role: true },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You do not have permission to manage seasonal rates for this hotel.',
      );
    }

    return membership;
  }

  private parseDate(value: string, field: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException(`${field} must use YYYY-MM-DD format.`);
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (
      Number.isNaN(date.getTime()) ||
      date.toISOString().slice(0, 10) !== value
    ) {
      throw new BadRequestException(`${field} is not a valid calendar date.`);
    }

    return date;
  }

  private validateName(name: string) {
    const normalized = name.trim();

    if (!normalized) {
      throw new BadRequestException('Seasonal rate name cannot be empty.');
    }

    if (normalized.length > 100) {
      throw new BadRequestException(
        'Seasonal rate name cannot exceed 100 characters.',
      );
    }

    return normalized;
  }

  private validatePrice(price: number) {
    if (!Number.isSafeInteger(price) || price <= 0) {
      throw new BadRequestException(
        'Seasonal nightly price must be a positive integer in minor currency units.',
      );
    }
  }

  private async validateRoomType(hotelId: string, roomTypeId: string) {
    const roomType = await this.prisma.roomType.findFirst({
      where: { id: roomTypeId, hotelId },
      select: { id: true, name: true, currency: true },
    });

    if (!roomType) {
      throw new NotFoundException('Room type not found for this hotel.');
    }

    return roomType;
  }

  private async ensureNoOverlap(
    hotelId: string,
    roomTypeId: string,
    startDate: Date,
    endDate: Date,
    excludeId?: string,
  ) {
    const overlap = await this.prisma.seasonalRate.findFirst({
      where: {
        hotelId,
        roomTypeId,
        isActive: true,
        ...(excludeId ? { id: { not: excludeId } } : {}),
        startDate: { lte: endDate },
        endDate: { gte: startDate },
      },
      select: { id: true, name: true },
    });

    if (overlap) {
      throw new ConflictException(
        `This date range overlaps the active seasonal rate "${overlap.name}".`,
      );
    }
  }

  async findAllForHotel(userId: string, hotelId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    return this.prisma.seasonalRate.findMany({
      where: { hotelId },
      include: {
        roomType: {
          select: {
            id: true,
            name: true,
            currency: true,
            basePriceMinor: true,
          },
        },
      },
      orderBy: [{ startDate: 'asc' }, { name: 'asc' }],
    });
  }

  async findOneForHotel(
    userId: string,
    hotelId: string,
    seasonalRateId: string,
  ) {
    await this.authorizeHotelStaff(userId, hotelId);

    const rate = await this.prisma.seasonalRate.findFirst({
      where: { id: seasonalRateId, hotelId },
      include: {
        roomType: {
          select: {
            id: true,
            name: true,
            currency: true,
            basePriceMinor: true,
          },
        },
      },
    });

    if (!rate) {
      throw new NotFoundException('Seasonal rate not found for this hotel.');
    }

    return rate;
  }

  async createForHotel(
    userId: string,
    hotelId: string,
    input: CreateSeasonalRateInput,
  ) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    const name = this.validateName(input.name);
    this.validatePrice(input.pricePerNightMinor);

    const startDate = this.parseDate(input.startDate, 'startDate');
    const endDate = this.parseDate(input.endDate, 'endDate');

    if (startDate > endDate) {
      throw new BadRequestException(
        'The seasonal rate end date must be on or after its start date.',
      );
    }

    await this.validateRoomType(hotelId, input.roomTypeId);

    await this.ensureNoOverlap(
      hotelId,
      input.roomTypeId,
      startDate,
      endDate,
    );

    try {
      return await this.prisma.seasonalRate.create({
        data: {
          hotelId,
          roomTypeId: input.roomTypeId,
          name,
          startDate,
          endDate,
          pricePerNightMinor: input.pricePerNightMinor,
        },
        include: {
          roomType: {
            select: { id: true, name: true, currency: true },
          },
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new ConflictException('The selected room type is no longer available.');
      }
      throw error;
    }
  }

  async updateForHotel(
    userId: string,
    hotelId: string,
    seasonalRateId: string,
    input: UpdateSeasonalRateInput,
  ) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    const existing = await this.prisma.seasonalRate.findFirst({
      where: { id: seasonalRateId, hotelId },
    });

    if (!existing) {
      throw new NotFoundException('Seasonal rate not found for this hotel.');
    }

    const roomTypeId = input.roomTypeId ?? existing.roomTypeId;
    const name =
      input.name !== undefined ? this.validateName(input.name) : existing.name;
    const startDate =
      input.startDate !== undefined
        ? this.parseDate(input.startDate, 'startDate')
        : existing.startDate;
    const endDate =
      input.endDate !== undefined
        ? this.parseDate(input.endDate, 'endDate')
        : existing.endDate;
    const price =
      input.pricePerNightMinor ?? existing.pricePerNightMinor;

    this.validatePrice(price);

    if (startDate > endDate) {
      throw new BadRequestException(
        'The seasonal rate end date must be on or after its start date.',
      );
    }

    await this.validateRoomType(hotelId, roomTypeId);

    const isActive = input.isActive ?? existing.isActive;

    if (isActive) {
      await this.ensureNoOverlap(
        hotelId,
        roomTypeId,
        startDate,
        endDate,
        seasonalRateId,
      );
    }

    return this.prisma.seasonalRate.update({
      where: { id: seasonalRateId },
      data: {
        roomTypeId,
        name,
        startDate,
        endDate,
        pricePerNightMinor: price,
        ...(input.isActive !== undefined
          ? { isActive: input.isActive }
          : {}),
      },
      include: {
        roomType: {
          select: { id: true, name: true, currency: true },
        },
      },
    });
  }

  async deactivateForHotel(
    userId: string,
    hotelId: string,
    seasonalRateId: string,
  ) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    const existing = await this.prisma.seasonalRate.findFirst({
      where: { id: seasonalRateId, hotelId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Seasonal rate not found for this hotel.');
    }

    return this.prisma.seasonalRate.update({
      where: { id: seasonalRateId },
      data: { isActive: false },
    });
  }
}
