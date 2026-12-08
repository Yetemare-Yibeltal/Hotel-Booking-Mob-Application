
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import {
  BookingStatus,
  HotelRole,
  PaymentStatus,
  RoomStatus,
} from '../generated/prisma';

import { PrismaService } from '../prisma/prisma.service';

const DASHBOARD_ACCESS_ROLES: HotelRole[] = [
  HotelRole.HOTEL_OWNER,
  HotelRole.HOTEL_MANAGER,
  HotelRole.RECEPTIONIST,
  HotelRole.ACCOUNTANT,
];

const REVENUE_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.CONFIRMED,
  BookingStatus.CHECKED_IN,
  BookingStatus.COMPLETED,
];

@Injectable()
export class HotelDashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getSummary(userId: string, hotelId: string) {
    // Verify that the authenticated user has active access
    // to this hotel and an authorized management role.
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        role: {
          in: DASHBOARD_ACCESS_ROLES,
        },
      },
      select: {
        role: true,
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You do not have permission to view this hotel dashboard',
      );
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
        status: true,
        city: true,
        country: true,
        currency: true,
        checkInTime: true,
        checkOutTime: true,
      },
    });

    if (!hotel) {
      throw new NotFoundException('Hotel not found');
    }

    const [
      totalRoomTypes,
      activeRoomTypes,
      totalRooms,
      roomGroups,
      totalBookings,
      bookingGroups,
      bookingValue,
      paidPayments,
    ] = await Promise.all([
      this.prisma.roomType.count({
        where: { hotelId },
      }),

      this.prisma.roomType.count({
        where: {
          hotelId,
          isActive: true,
        },
      }),

      this.prisma.room.count({
        where: { hotelId },
      }),

      this.prisma.room.groupBy({
        by: ['status'],
        where: { hotelId },
        _count: {
          _all: true,
        },
      }),

      this.prisma.booking.count({
        where: { hotelId },
      }),

      this.prisma.booking.groupBy({
        by: ['status'],
        where: { hotelId },
        _count: {
          _all: true,
        },
      }),

      this.prisma.booking.aggregate({
        where: {
          hotelId,
          status: {
            in: REVENUE_BOOKING_STATUSES,
          },
        },
        _sum: {
          totalAmountMinor: true,
        },
      }),

      this.prisma.payment.aggregate({
        where: {
          status: PaymentStatus.PAID,
          booking: {
            is: {
              hotelId,
            },
          },
        },
        _sum: {
          amountMinor: true,
        },
      }),
    ]);

    const roomCounts = roomGroups.reduce(
      (result, item) => {
        result[item.status] = item._count._all;
        return result;
      },
      {} as Record<RoomStatus, number>,
    );

    const bookingCounts = bookingGroups.reduce(
      (result, item) => {
        result[item.status] = item._count._all;
        return result;
      },
      {} as Record<BookingStatus, number>,
    );

    return {
      hotel,
      staffRole: membership.role,

      rooms: {
        total: totalRooms,
        available: roomCounts[RoomStatus.AVAILABLE] ?? 0,
        occupied: roomCounts[RoomStatus.OCCUPIED] ?? 0,
        reserved: roomCounts[RoomStatus.RESERVED] ?? 0,
        cleaning: roomCounts[RoomStatus.CLEANING] ?? 0,
        maintenance: roomCounts[RoomStatus.MAINTENANCE] ?? 0,
        outOfService: roomCounts[RoomStatus.OUT_OF_SERVICE] ?? 0,
      },

      roomTypes: {
        total: totalRoomTypes,
        active: activeRoomTypes,
        inactive: totalRoomTypes - activeRoomTypes,
      },

      bookings: {
        total: totalBookings,
        pending: bookingCounts[BookingStatus.PENDING] ?? 0,
        confirmed: bookingCounts[BookingStatus.CONFIRMED] ?? 0,
        checkedIn: bookingCounts[BookingStatus.CHECKED_IN] ?? 0,
        completed: bookingCounts[BookingStatus.COMPLETED] ?? 0,
        cancelled: bookingCounts[BookingStatus.CANCELLED] ?? 0,
        rejected: bookingCounts[BookingStatus.REJECTED] ?? 0,
        noShow: bookingCounts[BookingStatus.NO_SHOW] ?? 0,
      },

      revenue: {
        currency: hotel.currency,
        confirmedBookingValueMinor:
          bookingValue._sum.totalAmountMinor ?? 0,
        paidAmountMinor: paidPayments._sum.amountMinor ?? 0,
      },

      generatedAt: new Date().toISOString(),
    };
  }
}
