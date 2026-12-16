import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, HotelRole } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  private async authorizeHotelStaff(userId: string, hotelId: string) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        role: {
          in: [HotelRole.HOTEL_OWNER, HotelRole.HOTEL_MANAGER],
        },
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You do not have permission to manage reviews for this hotel.',
      );
    }

    return membership;
  }

  async createForCustomer(
    userId: string,
    bookingId: string,
    rating: number,
    comment: string,
    title?: string,
  ) {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      throw new BadRequestException('Rating must be an integer between 1 and 5.');
    }

    const normalizedComment = comment?.trim();
    const normalizedTitle = title?.trim();

    if (!normalizedComment || normalizedComment.length > 3000) {
      throw new BadRequestException('A review comment between 1 and 3000 characters is required.');
    }

    if (normalizedTitle && normalizedTitle.length > 150) {
      throw new BadRequestException('Review title cannot exceed 150 characters.');
    }

    const booking = await this.prisma.booking.findFirst({
      where: {
        id: bookingId,
        userId,
        status: BookingStatus.COMPLETED,
      },
      select: {
        id: true,
        hotelId: true,
      },
    });

    if (!booking) {
      throw new NotFoundException(
        'Completed booking not found for this customer. Only completed bookings can be reviewed.',
      );
    }

    try {
      return await this.prisma.review.create({
        data: {
          bookingId: booking.id,
          hotelId: booking.hotelId,
          userId,
          rating,
          title: normalizedTitle || null,
          comment: normalizedComment,
        },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
            },
          },
          booking: {
            select: {
              bookingReference: true,
            },
          },
        },
      });
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('This booking already has a review.');
      }

      throw error;
    }
  }

  async findForCustomer(userId: string) {
    return this.prisma.review.findMany({
      where: {
        userId,
      },
      include: {
        hotel: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        booking: {
          select: {
            bookingReference: true,
            checkInDate: true,
            checkOutDate: true,
          },
        },
        respondedBy: {
          select: {
            fullName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findPublicForHotel(hotelId: string) {
    return this.prisma.review.findMany({
      where: {
        hotelId,
        isVisible: true,
      },
      select: {
        id: true,
        rating: true,
        title: true,
        comment: true,
        response: true,
        respondedAt: true,
        createdAt: true,
        user: {
          select: {
            fullName: true,
          },
        },
        respondedBy: {
          select: {
            fullName: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
      take: 100,
    });
  }

  async getPublicSummary(hotelId: string) {
    const [summary, total] = await Promise.all([
      this.prisma.review.aggregate({
        where: {
          hotelId,
          isVisible: true,
        },
        _avg: {
          rating: true,
        },
        _count: {
          _all: true,
        },
      }),
      this.prisma.review.count({
        where: {
          hotelId,
          isVisible: true,
        },
      }),
    ]);

    return {
      averageRating: summary._avg.rating ?? 0,
      reviewCount: total,
    };
  }

  async findForHotelStaff(userId: string, hotelId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    return this.prisma.review.findMany({
      where: {
        hotelId,
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
        booking: {
          select: {
            bookingReference: true,
            checkInDate: true,
            checkOutDate: true,
          },
        },
        respondedBy: {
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

  async respondForHotel(
    userId: string,
    hotelId: string,
    reviewId: string,
    response: string,
  ) {
    await this.authorizeHotelStaff(userId, hotelId);

    const normalizedResponse = response?.trim();

    if (!normalizedResponse || normalizedResponse.length > 3000) {
      throw new BadRequestException('A response between 1 and 3000 characters is required.');
    }

    const result = await this.prisma.review.updateMany({
      where: {
        id: reviewId,
        hotelId,
      },
      data: {
        response: normalizedResponse,
        respondedById: userId,
        respondedAt: new Date(),
      },
    });

    if (result.count !== 1) {
      throw new NotFoundException('Review not found for this hotel.');
    }

    return this.prisma.review.findUnique({
      where: {
        id: reviewId,
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
          },
        },
        respondedBy: {
          select: {
            id: true,
            fullName: true,
          },
        },
      },
    });
  }

  async setVisibilityForHotel(
    userId: string,
    hotelId: string,
    reviewId: string,
    isVisible: boolean,
  ) {
    await this.authorizeHotelStaff(userId, hotelId);

    const result = await this.prisma.review.updateMany({
      where: {
        id: reviewId,
        hotelId,
      },
      data: {
        isVisible,
      },
    });

    if (result.count !== 1) {
      throw new NotFoundException('Review not found for this hotel.');
    }

    return this.prisma.review.findUnique({
      where: {
        id: reviewId,
      },
    });
  }
}
