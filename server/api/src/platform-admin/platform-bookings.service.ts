import { BadRequestException, Injectable } from '@nestjs/common';
import { BookingStatus, Prisma } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export type PlatformBookingsQuery = {
  page?: string;
  limit?: string;
  q?: string;
  status?: string;
  hotelId?: string;
};

@Injectable()
export class PlatformBookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PlatformBookingsQuery) {
    const parsedPage = Number.parseInt(query.page ?? '1', 10);
    const parsedLimit = Number.parseInt(query.limit ?? '20', 10);

    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 20;

    const where: Prisma.BookingWhereInput = {};

    if (query.status) {
      if (!Object.values(BookingStatus).includes(query.status as BookingStatus)) {
        throw new BadRequestException('Invalid booking status.');
      }

      where.status = query.status as BookingStatus;
    }

    if (query.hotelId?.trim()) {
      where.hotelId = query.hotelId.trim();
    }

    const search = query.q?.trim();

    if (search) {
      where.OR = [
        {
          bookingReference: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          user: {
            fullName: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
        {
          user: {
            email: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
        {
          hotel: {
            name: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
        {
          hotel: {
            city: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
      ];
    }

    const [total, bookings] = await this.prisma.$transaction([
      this.prisma.booking.count({ where }),

      this.prisma.booking.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          bookingReference: true,
          status: true,
          checkInDate: true,
          checkOutDate: true,
          numberOfRooms: true,
          adultCount: true,
          childCount: true,
          nightlyRateMinor: true,
          totalAmountMinor: true,
          currency: true,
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

          hotel: {
            select: {
              id: true,
              name: true,
              slug: true,
              city: true,
              country: true,
            },
          },

          roomType: {
            select: {
              id: true,
              name: true,
              nameAm: true,
            },
          },

          payments: {
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              paymentReference: true,
              method: true,
              status: true,
              amountMinor: true,
              currency: true,
              paidAt: true,
              createdAt: true,
            },
          },
        },
      }),
    ]);

    return {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      items: bookings,
    };
  }

  async getById(bookingId: string) {
    const booking = await this.prisma.booking.findUnique({
      where: { id: bookingId },
      select: {
        id: true,
        bookingReference: true,
        status: true,
        checkInDate: true,
        checkOutDate: true,
        numberOfRooms: true,
        adultCount: true,
        childCount: true,
        nightlyRateMinor: true,
        totalAmountMinor: true,
        currency: true,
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
            isActive: true,
          },
        },

        hotel: {
          select: {
            id: true,
            name: true,
            slug: true,
            address: true,
            city: true,
            region: true,
            country: true,
            phone: true,
            email: true,
            currency: true,
          },
        },

        roomType: {
          select: {
            id: true,
            name: true,
            nameAm: true,
            maxAdults: true,
            maxChildren: true,
            basePriceMinor: true,
            currency: true,
          },
        },

        payments: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            paymentReference: true,
            method: true,
            status: true,
            amountMinor: true,
            currency: true,
            instructions: true,
            paidAt: true,
            createdAt: true,
            refunds: {
              orderBy: { createdAt: 'desc' },
              select: {
                id: true,
                amountMinor: true,
                currency: true,
                status: true,
                reason: true,
                requestedAt: true,
                processedAt: true,
              },
            },
          },
        },

        roomAssignments: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            assignedAt: true,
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
      },
    });

    if (!booking) {
      throw new BadRequestException('Booking not found.');
    }

    return booking;
  }
}
