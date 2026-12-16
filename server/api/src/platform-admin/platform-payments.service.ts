import { BadRequestException, Injectable } from '@nestjs/common';
import { PaymentStatus, Prisma } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export type PlatformPaymentsQuery = {
  page?: string;
  limit?: string;
  q?: string;
  status?: string;
};

@Injectable()
export class PlatformPaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PlatformPaymentsQuery) {
    const parsedPage = Number.parseInt(query.page ?? '1', 10);
    const parsedLimit = Number.parseInt(query.limit ?? '20', 10);

    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 20;

    const where: Prisma.PaymentWhereInput = {};

    if (query.status) {
      if (!Object.values(PaymentStatus).includes(query.status as PaymentStatus)) {
        throw new BadRequestException('Invalid payment status.');
      }

      where.status = query.status as PaymentStatus;
    }

    const search = query.q?.trim();

    if (search) {
      where.OR = [
        {
          paymentReference: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          booking: {
            bookingReference: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
        {
          booking: {
            user: {
              fullName: {
                contains: search,
                mode: 'insensitive',
              },
            },
          },
        },
        {
          booking: {
            user: {
              email: {
                contains: search,
                mode: 'insensitive',
              },
            },
          },
        },
        {
          booking: {
            hotel: {
              name: {
                contains: search,
                mode: 'insensitive',
              },
            },
          },
        },
      ];
    }

    const [total, payments] = await this.prisma.$transaction([
      this.prisma.payment.count({ where }),

      this.prisma.payment.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          paymentReference: true,
          method: true,
          status: true,
          amountMinor: true,
          currency: true,
          paidAt: true,
          createdAt: true,
          updatedAt: true,

          booking: {
            select: {
              id: true,
              bookingReference: true,
              status: true,
              checkInDate: true,
              checkOutDate: true,
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                },
              },
              hotel: {
                select: {
                  id: true,
                  name: true,
                  city: true,
                },
              },
            },
          },

          refunds: {
            orderBy: { createdAt: 'desc' },
            select: {
              id: true,
              amountMinor: true,
              currency: true,
              status: true,
              requestedAt: true,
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
      items: payments,
    };
  }

  async getById(paymentId: string) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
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
        updatedAt: true,

        booking: {
          select: {
            id: true,
            bookingReference: true,
            status: true,
            checkInDate: true,
            checkOutDate: true,
            numberOfRooms: true,
            adultCount: true,
            childCount: true,
            totalAmountMinor: true,
            currency: true,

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
          },
        },

        refunds: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            amountMinor: true,
            currency: true,
            reason: true,
            status: true,
            reviewNotes: true,
            requestedAt: true,
            reviewedAt: true,
            processedAt: true,
          },
        },
      },
    });

    if (!payment) {
      throw new BadRequestException('Payment not found.');
    }

    return payment;
  }
}
