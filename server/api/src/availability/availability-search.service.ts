import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { BookingStatus, RoomStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { calculateStayPricing } from '../pricing/seasonal-pricing.util';

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

const BLOCKING_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
  BookingStatus.CHECKED_IN,
];

export interface AvailabilitySearchInput {
  checkInDate: string;
  checkOutDate: string;
  adultCount: number;
  childCount?: number;
  numberOfRooms: number;
}

@Injectable()
export class AvailabilitySearchService {
  constructor(private readonly prisma: PrismaService) {}

  async search(hotelSlug: string, input: AvailabilitySearchInput) {
    const checkInDate = this.parseDate(input.checkInDate, 'checkInDate');
    const checkOutDate = this.parseDate(input.checkOutDate, 'checkOutDate');

    if (checkOutDate <= checkInDate) {
      throw new BadRequestException('Check-out date must be after check-in date.');
    }

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (checkInDate < today) {
      throw new BadRequestException('Check-in date cannot be in the past.');
    }

    this.validatePositiveInteger(input.numberOfRooms, 'numberOfRooms', 1, 20);

    this.validatePositiveInteger(input.adultCount, 'adultCount', 1, 50);

    const childCount = input.childCount ?? 0;

    this.validatePositiveInteger(childCount, 'childCount', 0, 50);

    const numberOfNights = (checkOutDate.getTime() - checkInDate.getTime()) / MILLISECONDS_PER_DAY;

    const hotel = await this.prisma.hotel.findFirst({
      where: {
        slug: hotelSlug,
        status: 'ACTIVE',
        deletedAt: null,
      },
      select: {
        id: true,
        slug: true,
        name: true,
        city: true,
        country: true,
        currency: true,
        checkInTime: true,
        checkOutTime: true,
      },
    });

    if (!hotel) {
      throw new NotFoundException('Hotel not found.');
    }

    const roomTypes = await this.prisma.roomType.findMany({
      where: {
        hotelId: hotel.id,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        nameAm: true,
        description: true,
        descriptionAm: true,
        basePriceMinor: true,
        currency: true,
        maxAdults: true,
        maxChildren: true,
        bedConfig: true,
        sizeSqm: true,
        images: {
          orderBy: [
            { isPrimary: 'desc' },
            { sortOrder: 'asc' },
            { createdAt: 'asc' },
          ],
          select: {
            id: true,
            imageUrl: true,
            altText: true,
            sortOrder: true,
            isPrimary: true,
          },
        },
      },
      orderBy: {
        basePriceMinor: 'asc',
      },
    });

    if (roomTypes.length === 0) {
      return {
        hotel,
        search: {
          checkInDate: input.checkInDate,
          checkOutDate: input.checkOutDate,
          numberOfNights,
          adultCount: input.adultCount,
          childCount,
          numberOfRooms: input.numberOfRooms,
        },
        totalRoomTypes: 0,
        availableRoomTypes: 0,
        roomTypes: [],
      };
    }

    const [physicalRoomCounts, overlappingBookings] = await Promise.all([
      this.prisma.room.groupBy({
        by: ['roomTypeId'],
        where: {
          hotelId: hotel.id,
          status: {
            notIn: [RoomStatus.MAINTENANCE, RoomStatus.OUT_OF_SERVICE],
          },
        },
        _count: {
          _all: true,
        },
      }),

      this.prisma.booking.groupBy({
        by: ['roomTypeId'],
        where: {
          hotelId: hotel.id,
          status: {
            in: BLOCKING_BOOKING_STATUSES,
          },
          checkInDate: {
            lt: checkOutDate,
          },
          checkOutDate: {
            gt: checkInDate,
          },
        },
        _sum: {
          numberOfRooms: true,
        },
      }),
    ]);

    const physicalRoomMap = new Map(
      physicalRoomCounts.map((item) => [item.roomTypeId, item._count._all]),
    );

    const bookedRoomMap = new Map(
      overlappingBookings.map((item) => [item.roomTypeId, item._sum.numberOfRooms ?? 0]),
    );

    const seasonalRates = await this.prisma.seasonalRate.findMany({
      where: {
        hotelId: hotel.id,
        roomTypeId: { in: roomTypes.map((roomType) => roomType.id) },
        isActive: true,
        startDate: { lt: checkOutDate },
        endDate: { gte: checkInDate },
      },
      select: {
        roomTypeId: true,
        name: true,
        startDate: true,
        endDate: true,
        pricePerNightMinor: true,
      },
      orderBy: { startDate: 'asc' },
    });

    const seasonalRatesByRoomType = new Map<string, typeof seasonalRates>();
    for (const rate of seasonalRates) {
      const existing = seasonalRatesByRoomType.get(rate.roomTypeId) ?? [];
      existing.push(rate);
      seasonalRatesByRoomType.set(rate.roomTypeId, existing);
    }

    const results = roomTypes.map((roomType) => {
      const totalRooms = physicalRoomMap.get(roomType.id) ?? 0;
      const bookedRooms = bookedRoomMap.get(roomType.id) ?? 0;

      const availableRooms = Math.max(0, totalRooms - bookedRooms);

      const hasEnoughRooms = availableRooms >= input.numberOfRooms;

      const hasEnoughAdultCapacity = roomType.maxAdults * input.numberOfRooms >= input.adultCount;

      const hasEnoughChildCapacity = roomType.maxChildren * input.numberOfRooms >= childCount;

      let stayPricing = null;

      try {
        stayPricing = calculateStayPricing(
          checkInDate,
          checkOutDate,
          roomType.basePriceMinor,
          input.numberOfRooms,
          seasonalRatesByRoomType.get(roomType.id) ?? [],
        );
      } catch {
        stayPricing = null;
      }

      const isPriceValid = stayPricing !== null;

      const isAvailable =
        hasEnoughRooms &&
        hasEnoughAdultCapacity &&
        hasEnoughChildCapacity &&
        isPriceValid;

      return {
        ...roomType,
        totalRooms,
        bookedRooms,
        availableRooms,
        requestedRooms: input.numberOfRooms,
        hasEnoughAdultCapacity,
        hasEnoughChildCapacity,
        isAvailable,
        numberOfNights,
        totalPriceMinor: stayPricing?.totalAmountMinor ?? null,
        averageNightlyRateMinor: stayPricing?.averageNightlyRateMinor ?? null,
        nightlyPrices: stayPricing?.nightlyPrices ?? [],
      };
    });

    return {
      hotel,
      search: {
        checkInDate: input.checkInDate,
        checkOutDate: input.checkOutDate,
        numberOfNights,
        adultCount: input.adultCount,
        childCount,
        numberOfRooms: input.numberOfRooms,
      },
      totalRoomTypes: results.length,
      availableRoomTypes: results.filter((roomType) => roomType.isAvailable).length,
      roomTypes: results,
    };
  }

  private parseDate(value: string, fieldName: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException(`${fieldName} must use YYYY-MM-DD format.`);
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new BadRequestException(`${fieldName} is not a valid date.`);
    }

    return date;
  }

  private validatePositiveInteger(
    value: number,
    fieldName: string,
    minimum: number,
    maximum: number,
  ): void {
    if (!Number.isSafeInteger(value) || value < minimum || value > maximum) {
      throw new BadRequestException(
        `${fieldName} must be an integer between ${minimum} and ${maximum}.`,
      );
    }
  }
}
