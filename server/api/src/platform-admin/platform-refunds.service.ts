import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, RefundStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export type PlatformRefundsQuery = {
  page?: string;
  limit?: string;
  q?: string;
  status?: string;
};

@Injectable()
export class PlatformRefundsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PlatformRefundsQuery) {
    const parsedPage = Number.parseInt(query.page ?? '1', 10);
    const parsedLimit = Number.parseInt(query.limit ?? '20', 10);

    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;

    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 20;

    const where: Prisma.RefundWhereInput = {};

    if (query.status) {
      if (!Object.values(RefundStatus).includes(query.status as RefundStatus)) {
        throw new BadRequestException('Invalid refund status.');
      }

      where.status = query.status as RefundStatus;
    }

    const search = query.q?.trim();

    if (search) {
      where.OR = [
        {
          reason: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          reviewNotes: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          payment: {
            paymentReference: {
              contains: search,
              mode: 'insensitive',
            },
          },
        },
        {
          payment: {
            booking: {
              bookingReference: {
                contains: search,
                mode: 'insensitive',
              },
            },
          },
        },
        {
          payment: {
            booking: {
              user: {
                fullName: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
            },
          },
        },
        {
          payment: {
            booking: {
              user: {
                email: {
                  contains: search,
                  mode: 'insensitive',
                },
              },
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
      ];
    }

    const [total, refunds] = await this.prisma.$transaction([
      this.prisma.refund.count({ where }),
      this.prisma.refund.findMany({
        where,
        orderBy: {
          requestedAt: 'desc',
        },
        skip: (page - 1) * limit,
        take: limit,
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
          hotel: {
            select: {
              id: true,
              name: true,
              city: true,
            },
          },
          payment: {
            select: {
              id: true,
              paymentReference: true,
              status: true,
              method: true,
              booking: {
                select: {
                  id: true,
                  bookingReference: true,
                  user: {
                    select: {
                      id: true,
                      fullName: true,
                      email: true,
                    },
                  },
                },
              },
            },
          },
          requestedBy: {
            select: {
              id: true,
              fullName: true,
              email: true,
            },
          },
          reviewedBy: {
            select: {
              id: true,
              fullName: true,
              email: true,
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
      items: refunds,
    };
  }

  async getById(refundId: string) {
    const refund = await this.prisma.refund.findUnique({
      where: {
        id: refundId,
      },
      select: {
        id: true,
        hotelId: true,
        paymentId: true,
        requestedByUserId: true,
        reviewedByUserId: true,
        amountMinor: true,
        currency: true,
        reason: true,
        status: true,
        reviewNotes: true,
        requestedAt: true,
        reviewedAt: true,
        processedAt: true,
        createdAt: true,
        updatedAt: true,
        hotel: {
          select: {
            id: true,
            name: true,
            slug: true,
            city: true,
            country: true,
          },
        },
        payment: {
          select: {
            id: true,
            paymentReference: true,
            method: true,
            status: true,
            amountMinor: true,
            currency: true,
            paidAt: true,
            booking: {
              select: {
                id: true,
                bookingReference: true,
                status: true,
                checkInDate: true,
                checkOutDate: true,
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
              },
            },
          },
        },
        requestedBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
        reviewedBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    if (!refund) {
      throw new NotFoundException('Refund not found.');
    }

    return refund;
  }
}
