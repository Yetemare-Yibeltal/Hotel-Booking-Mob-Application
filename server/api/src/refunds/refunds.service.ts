import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HotelRole, PaymentStatus, RefundStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RefundsService {
  constructor(private readonly prisma: PrismaService) {}

  private async authorizeHotelStaff(userId: string, hotelId: string) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        role: {
          in: [HotelRole.HOTEL_OWNER, HotelRole.HOTEL_MANAGER, HotelRole.ACCOUNTANT],
        },
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have permission to manage refunds for this hotel.');
    }

    return membership;
  }

  /**
   * Customers may request a refund only for their own paid payment.
   * Requested, approved and processed refunds reserve part of the
   * original payment amount. Rejected requests release that amount.
   */
  async requestForCustomer(
    userId: string,
    paymentReference: string,
    amountMinor: number,
    reason: string,
  ) {
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0) {
      throw new BadRequestException(
        'Refund amount must be a positive integer in minor currency units.',
      );
    }

    const normalizedReason = reason?.trim();

    if (!normalizedReason || normalizedReason.length > 1000) {
      throw new BadRequestException('A refund reason between 1 and 1000 characters is required.');
    }

    try {
      return await this.prisma.$transaction(
        async (transaction) => {
          const payment = await transaction.payment.findFirst({
            where: {
              paymentReference,
              status: PaymentStatus.PAID,
              booking: {
                userId,
              },
            },
            select: {
              id: true,
              amountMinor: true,
              currency: true,
              booking: {
                select: {
                  hotelId: true,
                  bookingReference: true,
                },
              },
            },
          });

          if (!payment) {
            throw new NotFoundException('Paid payment not found for this customer.');
          }

          const reserved = await transaction.refund.aggregate({
            where: {
              paymentId: payment.id,
              status: {
                in: [RefundStatus.REQUESTED, RefundStatus.APPROVED, RefundStatus.PROCESSED],
              },
            },
            _sum: {
              amountMinor: true,
            },
          });

          const alreadyReserved = reserved._sum.amountMinor ?? 0;
          const remaining = payment.amountMinor - alreadyReserved;

          if (amountMinor > remaining) {
            throw new BadRequestException(
              `Refund amount exceeds the remaining refundable amount of ${remaining} ${payment.currency} minor units.`,
            );
          }

          return transaction.refund.create({
            data: {
              hotelId: payment.booking.hotelId,
              paymentId: payment.id,
              requestedByUserId: userId,
              amountMinor,
              currency: payment.currency,
              reason: normalizedReason,
              status: RefundStatus.REQUESTED,
            },
            include: {
              payment: {
                select: {
                  paymentReference: true,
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
      if (error instanceof Error && 'code' in error && error.code === 'P2034') {
        throw new ConflictException(
          'Another refund request was submitted at the same time. Please retry.',
        );
      }

      throw error;
    }
  }

  /**
   * List refund requests belonging only to the selected hotel.
   */
  async findForHotel(userId: string, hotelId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    return this.prisma.refund.findMany({
      where: {
        hotelId,
      },
      include: {
        payment: {
          select: {
            paymentReference: true,
            method: true,
            status: true,
            amountMinor: true,
            currency: true,
            booking: {
              select: {
                bookingReference: true,
                status: true,
                user: {
                  select: {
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
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * Approve or reject a pending refund request.
   */
  async reviewForHotel(
    userId: string,
    hotelId: string,
    refundId: string,
    decision: 'APPROVED' | 'REJECTED',
    reviewNotes?: string,
  ) {
    await this.authorizeHotelStaff(userId, hotelId);

    if (decision !== RefundStatus.APPROVED && decision !== RefundStatus.REJECTED) {
      throw new BadRequestException('Invalid refund decision.');
    }

    const notes = reviewNotes?.trim();

    if (notes && notes.length > 1000) {
      throw new BadRequestException('Review notes cannot exceed 1000 characters.');
    }

    const result = await this.prisma.refund.updateMany({
      where: {
        id: refundId,
        hotelId,
        status: RefundStatus.REQUESTED,
      },
      data: {
        status: decision,
        reviewedByUserId: userId,
        reviewedAt: new Date(),
        reviewNotes: notes || null,
      },
    });

    if (result.count !== 1) {
      const existing = await this.prisma.refund.findFirst({
        where: {
          id: refundId,
          hotelId,
        },
        select: {
          id: true,
        },
      });

      if (!existing) {
        throw new NotFoundException('Refund request not found for this hotel.');
      }

      throw new ConflictException('This refund request has already been reviewed.');
    }

    return this.prisma.refund.findUnique({
      where: {
        id: refundId,
      },
      include: {
        payment: {
          select: {
            paymentReference: true,
          },
        },
        requestedBy: {
          select: {
            id: true,
            fullName: true,
          },
        },
        reviewedBy: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
    });
  }

  /**
   * Record that an approved refund has actually been returned.
   * This does not transfer money or call a payment provider.
   */
  async markProcessedForHotel(userId: string, hotelId: string, refundId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    const result = await this.prisma.refund.updateMany({
      where: {
        id: refundId,
        hotelId,
        status: RefundStatus.APPROVED,
      },
      data: {
        status: RefundStatus.PROCESSED,
        processedAt: new Date(),
      },
    });

    if (result.count !== 1) {
      const existing = await this.prisma.refund.findFirst({
        where: {
          id: refundId,
          hotelId,
        },
        select: {
          status: true,
        },
      });

      if (!existing) {
        throw new NotFoundException('Refund request not found for this hotel.');
      }

      throw new ConflictException('Only an approved refund can be marked as processed.');
    }

    return this.prisma.refund.findUnique({
      where: {
        id: refundId,
      },
      include: {
        payment: {
          select: {
            paymentReference: true,
          },
        },
      },
    });
  }
}
