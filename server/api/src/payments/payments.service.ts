import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import {
  HotelRole,
  PaymentMethod,
  PaymentStatus,
} from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { InitiatePaymentDto } from './dto/initiate-payment.dto';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async initiate(
    userId: string,
    bookingReference: string,
    dto: InitiatePaymentDto,
  ) {
    const booking = await this.prisma.booking.findFirst({
      where: {
        bookingReference,
        userId,
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    if (booking.status !== 'PENDING') {
      throw new BadRequestException(
        'Payment can only be initiated for a pending booking.',
      );
    }



    const instructionsByMethod: Record<PaymentMethod, string> = {
      [PaymentMethod.PAY_AT_HOTEL]:
        'Your reservation is pending. Pay the hotel directly during check-in. The hotel must verify and record the payment.',
      [PaymentMethod.BANK_TRANSFER]:
        'Your bank transfer request is recorded as pending. Use the active bank account details displayed for this hotel on the payment screen. If no account details are listed, contact the hotel before transferring. Your payment will remain pending until the hotel verifies receipt.',
      [PaymentMethod.CBE]:
        'Your CBE payment request is recorded as pending. Use the active Commercial Bank of Ethiopia account details displayed for this hotel on the payment screen. If no CBE account details are listed, contact the hotel before transferring. Your payment will remain pending until the hotel verifies receipt.',
      [PaymentMethod.TELEBIRR]:
        'Your Telebirr payment request is recorded as pending. Use the active Telebirr payment details displayed for this hotel on the payment screen. If no Telebirr details are listed, contact the hotel before paying. Your payment will remain pending until the hotel verifies receipt.',
    };

    const instructions = instructionsByMethod[dto.method];

    return this.prisma.$transaction(async (transaction) => {
      // Serialize payment requests for this booking to prevent concurrent duplicates.
      await transaction.$queryRaw`
        SELECT pg_advisory_xact_lock(hashtext(${booking.id}))
      `;

      // Recheck booking status after acquiring the lock; it may have been cancelled.
      const currentBooking = await transaction.booking.findUnique({
        where: { id: booking.id },
        select: { status: true },
      });

      if (!currentBooking || currentBooking.status !== 'PENDING') {
        throw new BadRequestException(
          'Payment can only be initiated for a pending booking.',
        );
      }

      // Recheck after acquiring the lock because another request may have completed first.
      const existing = await transaction.payment.findFirst({
        where: {
          bookingId: booking.id,
          method: dto.method,
          status: PaymentStatus.PENDING,
        },
        orderBy: { createdAt: 'desc' },
      });

      if (existing) {
        return existing;
      }

      await transaction.payment.updateMany({
        where: {
          bookingId: booking.id,
          status: PaymentStatus.PENDING,
        },
        data: {
          status: PaymentStatus.CANCELLED,
        },
      });

      return transaction.payment.create({
        data: {
          paymentReference: `PAY-${randomUUID().replace(/-/g, '').slice(0, 16).toUpperCase()}`,
          bookingId: booking.id,
          method: dto.method,
          status: PaymentStatus.PENDING,
          amountMinor: booking.totalAmountMinor,
          currency: booking.currency,
          instructions,
        },
      });
    });
  }

  async findMine(userId: string, bookingReference: string) {
    const booking = await this.prisma.booking.findFirst({
      where: {
        bookingReference,
        userId,
      },
      select: { id: true },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found.');
    }

    return this.prisma.payment.findMany({
      where: { bookingId: booking.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  /**
   * Only active hotel owners, managers and accountants
   * may access payment management for their assigned hotel.
   */
  private async authorizeHotelStaff(userId: string, hotelId: string) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        role: {
          in: [
            HotelRole.HOTEL_OWNER,
            HotelRole.HOTEL_MANAGER,
            HotelRole.ACCOUNTANT,
          ],
        },
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You do not have permission to manage payments for this hotel.',
      );
    }

    return membership;
  }

  /**
   * List pending payments belonging only to the selected hotel.
   */
  async findPendingForHotel(userId: string, hotelId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    return this.prisma.payment.findMany({
      where: {
        status: PaymentStatus.PENDING,
        booking: {
          hotelId,
        },
      },
      include: {
        booking: {
          select: {
            bookingReference: true,
            status: true,
            totalAmountMinor: true,
            currency: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });
  }

  /**
   * Verify receipt of a payment and confirm its booking.
   * Both changes happen in one database transaction.
   */
  async verifyForHotel(
    userId: string,
    hotelId: string,
    paymentReference: string,
  ) {
    await this.authorizeHotelStaff(userId, hotelId);

    return this.prisma.$transaction(async (transaction) => {
      const payment = await transaction.payment.findFirst({
        where: {
          paymentReference,
          status: PaymentStatus.PENDING,
          booking: {
            hotelId,
          },
        },
        select: {
          id: true,
          bookingId: true,
        },
      });

      if (!payment) {
        throw new NotFoundException(
          'Pending payment not found for this hotel.',
        );
      }

      // Synchronize verification with cancellation and payment initiation.
      await transaction.$queryRaw`
        SELECT pg_advisory_xact_lock(hashtext(${payment.bookingId}))
      `;

      // Recheck after acquiring the booking lock.
      const currentPayment = await transaction.payment.findFirst({
        where: {
          paymentReference,
          status: PaymentStatus.PENDING,
          booking: {
            hotelId,
          },
        },
        select: {
          id: true,
          bookingId: true,
        },
      });

      if (!currentPayment) {
        throw new NotFoundException(
          'Pending payment not found for this hotel.',
        );
      }

      const paymentUpdate = await transaction.payment.updateMany({
        where: {
          id: currentPayment.id,
          status: PaymentStatus.PENDING,
        },
        data: {
          status: PaymentStatus.PAID,
          paidAt: new Date(),
        },
      });

      if (paymentUpdate.count !== 1) {
        throw new BadRequestException(
          'This payment has already been processed.',
        );
      }

      const bookingUpdate = await transaction.booking.updateMany({
        where: {
          id: currentPayment.bookingId,
          status: 'PENDING',
        },
        data: {
          status: 'CONFIRMED',
        },
      });

      if (bookingUpdate.count !== 1) {
        throw new BadRequestException(
          'The booking is no longer pending. Payment verification was cancelled.',
        );
      }

      return transaction.payment.findUnique({
        where: {
          id: currentPayment.id,
        },
        include: {
          booking: {
            select: {
              bookingReference: true,
              status: true,
              totalAmountMinor: true,
              currency: true,
            },
          },
        },
      });
    });
  }
}
