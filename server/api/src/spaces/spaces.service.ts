import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HotelRole, SpaceBookingStatus, SpaceStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSpaceDto } from './dto/create-space.dto';
import { UpdateSpaceDto } from './dto/update-space.dto';
import { CreateSpaceBookingDto } from './dto/create-space-booking.dto';
import { UpdateSpaceBookingDto } from './dto/update-space-booking.dto';

@Injectable()
export class SpacesService {
  constructor(private readonly prisma: PrismaService) {}

  private async authorizeHotelStaff(userId: string, hotelId: string, canManage = false) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: { userId, hotelId, isActive: true },
      select: { id: true, role: true },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have access to this hotel.');
    }

    if (
      canManage &&
      membership.role !== HotelRole.HOTEL_OWNER &&
      membership.role !== HotelRole.HOTEL_MANAGER
    ) {
      throw new ForbiddenException(
        'Only hotel owners and managers can manage spaces and reservations.',
      );
    }

    return membership;
  }

  async findAllForHotel(userId: string, hotelId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    return this.prisma.space.findMany({
      where: { hotelId },
      orderBy: [{ status: 'asc' }, { name: 'asc' }],
      include: {
        _count: {
          select: { bookings: true },
        },
      },
    });
  }

  async findOneForHotel(userId: string, hotelId: string, spaceId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    const space = await this.prisma.space.findFirst({
      where: { id: spaceId, hotelId },
      include: {
        bookings: {
          where: {
            status: {
              in: [SpaceBookingStatus.PENDING, SpaceBookingStatus.CONFIRMED],
            },
          },
          orderBy: { startAt: 'asc' },
        },
      },
    });

    if (!space) {
      throw new NotFoundException('Space not found.');
    }

    return space;
  }

  async createForHotel(userId: string, hotelId: string, input: CreateSpaceDto) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    this.validatePricing(input.pricePerHourMinor, input.pricePerDayMinor);

    if (input.pricePerHourMinor == null && input.pricePerDayMinor == null) {
      throw new BadRequestException('Set at least an hourly or daily price.');
    }

    return this.prisma.space.create({
      data: {
        hotelId,
        name: input.name.trim(),
        nameAm: input.nameAm?.trim() || null,
        description: input.description ?? null,
        descriptionAm: input.descriptionAm ?? null,
        category: input.category,
        capacity: input.capacity,
        location: input.location ?? null,
        pricePerHourMinor: input.pricePerHourMinor ?? null,
        pricePerDayMinor: input.pricePerDayMinor ?? null,
        currency: (input.currency ?? 'ETB').toUpperCase(),
        isAvailable: input.isAvailable ?? true,
      },
    });
  }

  async updateForHotel(userId: string, hotelId: string, spaceId: string, input: UpdateSpaceDto) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    const existing = await this.prisma.space.findFirst({
      where: { id: spaceId, hotelId },
    });

    if (!existing) {
      throw new NotFoundException('Space not found.');
    }

    const hourly =
      input.pricePerHourMinor !== undefined ? input.pricePerHourMinor : existing.pricePerHourMinor;

    const daily =
      input.pricePerDayMinor !== undefined ? input.pricePerDayMinor : existing.pricePerDayMinor;

    this.validatePricing(hourly, daily);

    if (hourly == null && daily == null) {
      throw new BadRequestException('A space must have an hourly or daily price.');
    }

    return this.prisma.space.update({
      where: { id: existing.id },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.nameAm !== undefined ? { nameAm: input.nameAm?.trim() || null } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.descriptionAm !== undefined ? { descriptionAm: input.descriptionAm } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.capacity !== undefined ? { capacity: input.capacity } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.pricePerHourMinor !== undefined
          ? { pricePerHourMinor: input.pricePerHourMinor }
          : {}),
        ...(input.pricePerDayMinor !== undefined
          ? { pricePerDayMinor: input.pricePerDayMinor }
          : {}),
        ...(input.currency !== undefined ? { currency: input.currency.toUpperCase() } : {}),
        ...(input.isAvailable !== undefined ? { isAvailable: input.isAvailable } : {}),
      },
    });
  }

  async deactivateForHotel(userId: string, hotelId: string, spaceId: string) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    const existing = await this.prisma.space.findFirst({
      where: { id: spaceId, hotelId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Space not found.');
    }

    return this.prisma.space.update({
      where: { id: existing.id },
      data: {
        status: SpaceStatus.INACTIVE,
        isAvailable: false,
      },
    });
  }

  async findBookingsForSpace(userId: string, hotelId: string, spaceId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    const space = await this.prisma.space.findFirst({
      where: { id: spaceId, hotelId },
      select: { id: true },
    });

    if (!space) {
      throw new NotFoundException('Space not found.');
    }

    return this.prisma.spaceBooking.findMany({
      where: { hotelId, spaceId },
      orderBy: { startAt: 'desc' },
    });
  }

  async createBooking(
    userId: string,
    hotelId: string,
    spaceId: string,
    input: CreateSpaceBookingDto,
  ) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    const startAt = new Date(input.startAt);
    const endAt = new Date(input.endAt);

    this.validateWindow(startAt, endAt);

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const space = await tx.space.findFirst({
            where: { id: spaceId, hotelId },
          });

          if (!space) {
            throw new NotFoundException('Space not found.');
          }

          if (space.status !== SpaceStatus.ACTIVE || !space.isAvailable) {
            throw new ConflictException('This space is not currently available.');
          }

          if (input.guestCount > space.capacity) {
            throw new BadRequestException(
              `Guest count exceeds this space capacity of ${space.capacity}.`,
            );
          }

          const overlap = await tx.spaceBooking.findFirst({
            where: {
              hotelId,
              spaceId,
              status: {
                in: [SpaceBookingStatus.PENDING, SpaceBookingStatus.CONFIRMED],
              },
              startAt: { lt: endAt },
              endAt: { gt: startAt },
            },
            select: { id: true },
          });

          if (overlap) {
            throw new ConflictException(
              'This space already has a reservation during the requested period.',
            );
          }

          return tx.spaceBooking.create({
            data: {
              hotelId,
              spaceId,
              customerName: input.customerName.trim(),
              customerPhone: input.customerPhone ?? null,
              customerEmail: input.customerEmail ?? null,
              startAt,
              endAt,
              guestCount: input.guestCount,
              totalAmountMinor: input.totalAmountMinor,
              notes: input.notes ?? null,
            },
          });
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (error) {
      if (this.isPrismaCode(error, 'P2034')) {
        throw new ConflictException(
          'A concurrent reservation was created. Check availability and retry.',
        );
      }

      throw error;
    }
  }

  async updateBooking(
    userId: string,
    hotelId: string,
    spaceId: string,
    bookingId: string,
    input: UpdateSpaceBookingDto,
  ) {
    await this.authorizeHotelStaff(userId, hotelId, true);

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const booking = await tx.spaceBooking.findFirst({
            where: { id: bookingId, hotelId, spaceId },
          });

          if (!booking) {
            throw new NotFoundException('Space reservation not found.');
          }

          const nextStatus = input.status ?? booking.status;

          if (
            nextStatus === SpaceBookingStatus.PENDING ||
            nextStatus === SpaceBookingStatus.CONFIRMED
          ) {
            const space = await tx.space.findFirst({
              where: { id: spaceId, hotelId },
            });

            if (!space) {
              throw new NotFoundException('Space not found.');
            }

            if (space.status !== SpaceStatus.ACTIVE || !space.isAvailable) {
              throw new ConflictException('This space is not currently available.');
            }

            if (input.guestCount !== undefined && input.guestCount > space.capacity) {
              throw new BadRequestException(
                `Guest count exceeds this space capacity of ${space.capacity}.`,
              );
            }

            const overlap = await tx.spaceBooking.findFirst({
              where: {
                id: { not: bookingId },
                hotelId,
                spaceId,
                status: {
                  in: [SpaceBookingStatus.PENDING, SpaceBookingStatus.CONFIRMED],
                },
                startAt: { lt: booking.endAt },
                endAt: { gt: booking.startAt },
              },
              select: { id: true },
            });

            if (overlap) {
              throw new ConflictException('Another active reservation overlaps this reservation.');
            }
          }

          return tx.spaceBooking.update({
            where: { id: booking.id },
            data: {
              ...(input.status !== undefined ? { status: input.status } : {}),
              ...(input.guestCount !== undefined ? { guestCount: input.guestCount } : {}),
              ...(input.totalAmountMinor !== undefined
                ? { totalAmountMinor: input.totalAmountMinor }
                : {}),
              ...(input.notes !== undefined ? { notes: input.notes } : {}),
            },
          });
        },
        { isolationLevel: 'Serializable' },
      );
    } catch (error) {
      if (this.isPrismaCode(error, 'P2034')) {
        throw new ConflictException('A concurrent reservation update occurred. Please retry.');
      }

      throw error;
    }
  }

  private validatePricing(hourly: number | null | undefined, daily: number | null | undefined) {
    for (const price of [hourly, daily]) {
      if (price !== null && price !== undefined && (!Number.isSafeInteger(price) || price < 0)) {
        throw new BadRequestException(
          'Prices must be non-negative safe integers in minor currency units.',
        );
      }
    }
  }

  private validateWindow(startAt: Date, endAt: Date) {
    if (!Number.isFinite(startAt.getTime()) || !Number.isFinite(endAt.getTime())) {
      throw new BadRequestException('Reservation dates must be valid.');
    }

    if (endAt <= startAt) {
      throw new BadRequestException('Reservation end must be later than its start.');
    }
  }

  private isPrismaCode(error: unknown, code: string): boolean {
    return typeof error === 'object' && error !== null && 'code' in error && error.code === code;
  }
}
