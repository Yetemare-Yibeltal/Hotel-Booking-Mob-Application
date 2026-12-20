import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, HotelRole, PaymentStatus, RoomStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { generateBookingReference } from './booking-reference.util';
import { isBookingTransitionAllowed } from './booking-state-machine';
import { calculateStayPricing } from '../pricing/seasonal-pricing.util';
import type { CreateBookingDto } from './dto/create-booking.dto';
import type { CancelBookingDto } from './dto/cancel-booking.dto';

const MAX_TRANSACTION_ATTEMPTS = 3;
const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

const BLOCKING_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
  BookingStatus.CHECKED_IN,
];

const BOOKING_MANAGEMENT_ROLES: HotelRole[] = [
  HotelRole.HOTEL_OWNER,
  HotelRole.HOTEL_MANAGER,
  HotelRole.RECEPTIONIST,
  HotelRole.ACCOUNTANT,
];

interface HotelBookingListQuery {
  page?: string;
  limit?: string;
  search?: string;
  status?: string;
  checkInFrom?: string;
  checkInTo?: string;
}

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Creates a booking for an authenticated customer.
   *
   * The hotel is identified by its public slug.
   * The customer ID always comes from the authenticated request.
   */
  async create(hotelSlug: string, userId: string, dto: CreateBookingDto) {
    const checkInDate = this.parseDate(dto.checkInDate);
    const checkOutDate = this.parseDate(dto.checkOutDate);

    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    if (checkInDate < today) {
      throw new BadRequestException('Check-in date cannot be in the past');
    }

    if (checkOutDate <= checkInDate) {
      throw new BadRequestException('Check-out date must be after check-in date');
    }

    const numberOfNights = (checkOutDate.getTime() - checkInDate.getTime()) / MILLISECONDS_PER_DAY;

    for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            const hotel = await tx.hotel.findFirst({
              where: {
                slug: hotelSlug,
                status: 'ACTIVE',
                deletedAt: null,
              },
              select: {
                id: true,
                name: true,
              },
            });

            if (!hotel) {
              throw new NotFoundException('Hotel not found');
            }

            const roomType = await tx.roomType.findFirst({
              where: {
                id: dto.roomTypeId,
                hotelId: hotel.id,
                isActive: true,
              },
              select: {
                id: true,
                hotelId: true,
                name: true,
                basePriceMinor: true,
                currency: true,
                maxAdults: true,
                maxChildren: true,
              },
            });

            if (!roomType) {
              throw new NotFoundException('Room type not found or unavailable');
            }

            if (dto.adultCount > roomType.maxAdults * dto.numberOfRooms) {
              throw new BadRequestException(
                'The selected room capacity is insufficient for the adults',
              );
            }

            if ((dto.childCount ?? 0) > roomType.maxChildren * dto.numberOfRooms) {
              throw new BadRequestException(
                'The selected room capacity is insufficient for the children',
              );
            }

            const seasonalRates = await tx.seasonalRate.findMany({
              where: {
                hotelId: hotel.id,
                roomTypeId: roomType.id,
                isActive: true,
                startDate: { lt: checkOutDate },
                endDate: { gte: checkInDate },
              },
              select: {
                name: true,
                startDate: true,
                endDate: true,
                pricePerNightMinor: true,
              },
              orderBy: { startDate: 'asc' },
            });

            let stayPricing;
            try {
              stayPricing = calculateStayPricing(
                checkInDate,
                checkOutDate,
                roomType.basePriceMinor,
                dto.numberOfRooms,
                seasonalRates,
              );
            } catch {
              throw new ConflictException('The room pricing is invalid for this booking.');
            }

            const totalAmountMinor = stayPricing.totalAmountMinor;

            // Count physical rooms that are not out of service
            // or under maintenance.
            const totalPhysicalRooms = await tx.room.count({
              where: {
                hotelId: hotel.id,
                roomTypeId: roomType.id,
                status: {
                  notIn: [RoomStatus.MAINTENANCE, RoomStatus.OUT_OF_SERVICE],
                },
              },
            });

            if (totalPhysicalRooms < dto.numberOfRooms) {
              throw new ConflictException('Not enough rooms are available for this room type');
            }

            // Existing bookings block availability when their
            // dates overlap the requested stay.
            const overlappingBookings = await tx.booking.findMany({
              where: {
                hotelId: hotel.id,
                roomTypeId: roomType.id,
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
              select: {
                numberOfRooms: true,
              },
            });

            const alreadyReserved = overlappingBookings.reduce(
              (total, booking) => total + booking.numberOfRooms,
              0,
            );

            const availableRooms = totalPhysicalRooms - alreadyReserved;

            if (availableRooms < dto.numberOfRooms) {
              throw new ConflictException('Not enough rooms are available for the selected dates');
            }

            const booking = await tx.booking.create({
              data: {
                bookingReference: generateBookingReference(),
                userId,
                hotelId: hotel.id,
                roomTypeId: roomType.id,
                checkInDate,
                checkOutDate,
                numberOfRooms: dto.numberOfRooms,
                adultCount: dto.adultCount,
                childCount: dto.childCount ?? 0,
                nightlyRateMinor: stayPricing.averageNightlyRateMinor,
                totalAmountMinor,
                currency: roomType.currency,
                status: BookingStatus.PENDING,
                specialRequests: dto.specialRequests?.trim() || null,
              },
              include: {
                hotel: {
                  select: {
                    id: true,
                    slug: true,
                    name: true,
                    city: true,
                    country: true,
                  },
                },
                roomType: {
                  select: {
                    id: true,
                    name: true,
                    basePriceMinor: true,
                    currency: true,
                  },
                },
              },
            });

            return booking;
          },
          {
            isolationLevel: 'Serializable',
          },
        );
      } catch (error) {
        const isSerializationConflict =
          typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2034';

        if (isSerializationConflict && attempt < MAX_TRANSACTION_ATTEMPTS) {
          continue;
        }

        if (isSerializationConflict) {
          throw new ConflictException('Booking availability changed. Please try again.');
        }

        throw error;
      }
    }

    throw new ConflictException('Unable to complete the booking. Please try again.');
  }

  /**
   * Retrieves one booking for authorized staff, scoped to the requested hotel.
   */
  async findOneForHotelStaff(userId: string, hotelId: string, bookingId: string) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        role: { in: BOOKING_MANAGEMENT_ROLES },
      },
      select: { id: true },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have permission to manage bookings for this hotel');
    }

    const hotel = await this.prisma.hotel.findFirst({
      where: { id: hotelId, deletedAt: null },
      select: { id: true, name: true, slug: true },
    });

    if (!hotel) {
      throw new NotFoundException('Hotel not found');
    }

    const booking = await this.prisma.booking.findFirst({
      where: { id: bookingId, hotelId },
      select: {
        id: true,
        bookingReference: true,
        checkInDate: true,
        checkOutDate: true,
        numberOfRooms: true,
        adultCount: true,
        childCount: true,
        nightlyRateMinor: true,
        totalAmountMinor: true,
        currency: true,
        status: true,
        specialRequests: true,
        cancellationReason: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: { id: true, fullName: true, email: true, phone: true },
        },
        roomType: {
          select: { id: true, name: true },
        },
        roomAssignments: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            releasedAt: true,
            room: {
              select: {
                id: true,
                roomNumber: true,
                status: true,
              },
            },
          },
        },
        payments: {
          select: {
            paymentReference: true,
            method: true,
            status: true,
            amountMinor: true,
            currency: true,
            createdAt: true,
            paidAt: true,
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!booking) {
      throw new NotFoundException('Reservation not found for this hotel');
    }

    return { hotel, ...booking };
  }

  /**
   * Lists bookings belonging to a hotel for authorized hotel staff.
   *
   * Results are scoped to the requested hotel and include only
   * the guest fields required by the hotel administration interface.
   */
  async findForHotelStaff(userId: string, hotelId: string, query: HotelBookingListQuery) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        role: {
          in: BOOKING_MANAGEMENT_ROLES,
        },
      },
      select: {
        id: true,
      },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have permission to manage bookings for this hotel');
    }

    const hotel = await this.prisma.hotel.findFirst({
      where: {
        id: hotelId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
      },
    });

    if (!hotel) {
      throw new NotFoundException('Hotel not found');
    }

    const page = this.parsePositiveInteger(query.page, 1, 'page');

    const limit = Math.min(
      this.parsePositiveInteger(query.limit, DEFAULT_PAGE_SIZE, 'limit'),
      MAX_PAGE_SIZE,
    );

    const search = query.search?.trim();

    if (search && search.length > 100) {
      throw new BadRequestException('Search text cannot exceed 100 characters');
    }

    let status: BookingStatus | undefined;

    if (query.status) {
      const requestedStatus = query.status.trim().toUpperCase();

      if (!Object.values(BookingStatus).includes(requestedStatus as BookingStatus)) {
        throw new BadRequestException('Invalid booking status');
      }

      status = requestedStatus as BookingStatus;
    }

    const checkInFrom = query.checkInFrom ? this.parseDate(query.checkInFrom) : undefined;

    const checkInTo = query.checkInTo ? this.parseDate(query.checkInTo) : undefined;

    if (checkInFrom && checkInTo && checkInTo < checkInFrom) {
      throw new BadRequestException('The end date cannot be earlier than the start date');
    }

    const where = {
      hotelId,
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              {
                bookingReference: {
                  contains: search,
                  mode: 'insensitive' as const,
                },
              },
              {
                user: {
                  is: {
                    fullName: {
                      contains: search,
                      mode: 'insensitive' as const,
                    },
                  },
                },
              },
              {
                user: {
                  is: {
                    email: {
                      contains: search,
                      mode: 'insensitive' as const,
                    },
                  },
                },
              },
              {
                user: {
                  is: {
                    phone: {
                      contains: search,
                    },
                  },
                },
              },
            ],
          }
        : {}),
      ...(checkInFrom || checkInTo
        ? {
            checkInDate: {
              ...(checkInFrom ? { gte: checkInFrom } : {}),
              ...(checkInTo ? { lte: checkInTo } : {}),
            },
          }
        : {}),
    };

    const skip = (page - 1) * limit;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.booking.findMany({
        where,
        orderBy: [{ checkInDate: 'asc' }, { createdAt: 'desc' }],
        skip,
        take: limit,
        select: {
          id: true,
          bookingReference: true,
          checkInDate: true,
          checkOutDate: true,
          numberOfRooms: true,
          adultCount: true,
          childCount: true,
          nightlyRateMinor: true,
          totalAmountMinor: true,
          currency: true,
          status: true,
          specialRequests: true,
          cancellationReason: true,
          createdAt: true,
          updatedAt: true,
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
            },
          },
          roomType: {
            select: {
              id: true,
              name: true,
            },
          },
          payments: {
            select: {
              paymentReference: true,
              method: true,
              status: true,
              amountMinor: true,
              currency: true,
              createdAt: true,
              paidAt: true,
            },
            orderBy: {
              createdAt: 'desc',
            },
          },
        },
      }),
      this.prisma.booking.count({ where }),
    ]);

    return {
      hotel,
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  /**
   * Returns the authenticated customer's recent bookings.
   */
  async findMine(userId: string) {
    return this.prisma.booking.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 100,
      include: {
        hotel: {
          select: {
            id: true,
            slug: true,
            name: true,
            city: true,
            country: true,
          },
        },
        roomType: {
          select: {
            id: true,
            name: true,
            basePriceMinor: true,
            currency: true,
          },
        },
      },
    });
  }

  /**
   * Retrieves one booking belonging to the authenticated customer.
   */
  async findOneMine(userId: string, bookingReference: string) {
    const booking = await this.prisma.booking.findFirst({
      where: {
        userId,
        bookingReference,
      },
      include: {
        hotel: true,
        roomType: true,
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found');
    }

    return booking;
  }

  /**
   * Cancels a booking belonging to the authenticated customer.
   *
   * Booking cancellation and physical room release happen in one
   * serializable transaction so room assignments cannot remain active.
   */
  async cancelMine(userId: string, bookingReference: string, dto: CancelBookingDto) {
    for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            const booking = await tx.booking.findFirst({
              where: {
                userId,
                bookingReference,
              },
            });

            if (!booking) {
              throw new NotFoundException('Booking not found');
            }

            // Use the same lock as payment initiation to serialize both operations.
            await tx.$queryRaw`
              SELECT pg_advisory_xact_lock(hashtext(${booking.id}))
            `;

            const currentBooking = await tx.booking.findUnique({
              where: { id: booking.id },
              select: { status: true },
            });

            if (!currentBooking) {
              throw new NotFoundException('Booking not found');
            }

            if (!isBookingTransitionAllowed(currentBooking.status, BookingStatus.CANCELLED)) {
              throw new ConflictException(
                `A booking with status ${currentBooking.status} cannot be cancelled`,
              );
            }

            const result = await tx.booking.updateMany({
              where: {
                id: booking.id,
                userId,
                status: currentBooking.status,
              },
              data: {
                status: BookingStatus.CANCELLED,
                cancellationReason: dto.cancellationReason?.trim() || null,
              },
            });

            if (result.count === 0) {
              throw new ConflictException(
                'The booking status changed. Please refresh and try again.',
              );
            }

            // Preserve payment history while cancelling outstanding requests.
            await tx.payment.updateMany({
              where: {
                bookingId: booking.id,
                status: PaymentStatus.PENDING,
              },
              data: {
                status: PaymentStatus.CANCELLED,
              },
            });

            await tx.roomAssignment.updateMany({
              where: {
                bookingId: booking.id,
                hotelId: booking.hotelId,
                releasedAt: null,
              },
              data: {
                releasedAt: new Date(),
                releaseReason:
                  dto.cancellationReason?.trim() ||
                  'Automatically released because the customer cancelled the booking.',
              },
            });

            return tx.booking.findUniqueOrThrow({
              where: {
                id: booking.id,
              },
              include: {
                hotel: {
                  select: {
                    id: true,
                    slug: true,
                    name: true,
                  },
                },
                roomType: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
              },
            });
          },
          {
            isolationLevel: 'Serializable',
          },
        );
      } catch (error) {
        const isSerializationConflict =
          typeof error === 'object' &&
          error !== null &&
          'code' in error &&
          error.code === 'P2034';

        if (isSerializationConflict && attempt < MAX_TRANSACTION_ATTEMPTS) {
          continue;
        }

        if (isSerializationConflict) {
          throw new ConflictException(
            'The booking changed while it was being cancelled. Please refresh and try again.',
          );
        }

        throw error;
      }
    }

    throw new ConflictException('Unable to cancel the booking. Please try again.');
  }

  /**
   * Parses a positive integer query parameter.
   */
  private parsePositiveInteger(
    value: string | undefined,
    defaultValue: number,
    fieldName: string,
  ): number {
    if (value === undefined || value === '') {
      return defaultValue;
    }

    const parsed = Number(value);

    if (!Number.isSafeInteger(parsed) || parsed < 1) {
      throw new BadRequestException(`${fieldName} must be a positive integer`);
    }

    return parsed;
  }

  /**
   * Parses a strict YYYY-MM-DD date without local timezone shifts.
   */
  private parseDate(value: string): Date {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      throw new BadRequestException('Dates must use the YYYY-MM-DD format');
    }

    const date = new Date(`${value}T00:00:00.000Z`);

    if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
      throw new BadRequestException('Invalid booking date');
    }

    return date;
  }
}
