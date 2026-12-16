import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PlatformAdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getOverview() {
    const [
      totalUsers,
      activeUsers,
      totalHotels,
      hotelStatuses,
      totalBookings,
      bookingStatuses,
      totalPayments,
      paymentStatuses,
      paidTotalsByCurrency,
      totalRefunds,
      refundStatuses,
      recentBookings,
      recentHotels,
      recentUsers,
    ] = await Promise.all([
      this.prisma.user.count({
        where: { deletedAt: null },
      }),

      this.prisma.user.count({
        where: {
          deletedAt: null,
          isActive: true,
        },
      }),

      this.prisma.hotel.count({
        where: { deletedAt: null },
      }),

      this.prisma.hotel.groupBy({
        by: ['status'],
        where: { deletedAt: null },
        _count: { _all: true },
      }),

      this.prisma.booking.count(),

      this.prisma.booking.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),

      this.prisma.payment.count(),

      this.prisma.payment.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),

      this.prisma.payment.groupBy({
        by: ['currency'],
        where: { status: 'PAID' },
        _sum: { amountMinor: true },
      }),

      this.prisma.refund.count(),

      this.prisma.refund.groupBy({
        by: ['status'],
        _count: { _all: true },
      }),

      this.prisma.booking.findMany({
        take: 8,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          bookingReference: true,
          status: true,
          checkInDate: true,
          checkOutDate: true,
          totalAmountMinor: true,
          currency: true,
          createdAt: true,
          hotel: {
            select: {
              id: true,
              name: true,
              city: true,
            },
          },
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
            },
          },
        },
      }),

      this.prisma.hotel.findMany({
        where: { deletedAt: null },
        take: 6,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          name: true,
          slug: true,
          city: true,
          status: true,
          createdAt: true,
        },
      }),

      this.prisma.user.findMany({
        where: { deletedAt: null },
        take: 6,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          isActive: true,
          createdAt: true,
        },
      }),
    ]);

    return {
      generatedAt: new Date().toISOString(),

      metrics: {
        totalUsers,
        activeUsers,
        inactiveUsers: totalUsers - activeUsers,
        totalHotels,
        totalBookings,
        totalPayments,
        totalRefunds,
      },

      hotelsByStatus: hotelStatuses.map((item) => ({
        status: item.status,
        count: item._count._all,
      })),

      bookingsByStatus: bookingStatuses.map((item) => ({
        status: item.status,
        count: item._count._all,
      })),

      paymentsByStatus: paymentStatuses.map((item) => ({
        status: item.status,
        count: item._count._all,
      })),

      paidTotalsByCurrency: paidTotalsByCurrency.map((item) => ({
        currency: item.currency,
        amountMinor: item._sum.amountMinor ?? 0,
      })),

      refundsByStatus: refundStatuses.map((item) => ({
        status: item.status,
        count: item._count._all,
      })),

      recentBookings,
      recentHotels,
      recentUsers,
    };
  }
}
