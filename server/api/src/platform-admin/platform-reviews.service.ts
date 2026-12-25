import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Review } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export type PlatformReviewsQuery = {
  page?: string;
  limit?: string;
  q?: string;
  hotelId?: string;
  rating?: string;
  isVisible?: string;
};

@Injectable()
export class PlatformReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PlatformReviewsQuery) {
    const parsedPage = Number.parseInt(query.page ?? '1', 10);
    const parsedLimit = Number.parseInt(query.limit ?? '20', 10);

    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 20;

    const where: Prisma.ReviewWhereInput = {};

    if (query.hotelId?.trim()) {
      where.hotelId = query.hotelId.trim();
    }

    if (query.rating?.trim()) {
      const rating = Number.parseInt(query.rating, 10);

      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        throw new BadRequestException('Rating filter must be an integer between 1 and 5.');
      }

      where.rating = rating;
    }

    if (query.isVisible?.trim()) {
      if (!['true', 'false'].includes(query.isVisible.trim().toLowerCase())) {
        throw new BadRequestException('Visibility filter must be true or false.');
      }

      where.isVisible = query.isVisible.trim().toLowerCase() === 'true';
    }

    const search = query.q?.trim();

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { comment: { contains: search, mode: 'insensitive' } },
        { user: { fullName: { contains: search, mode: 'insensitive' } } },
        { user: { email: { contains: search, mode: 'insensitive' } } },
        { hotel: { name: { contains: search, mode: 'insensitive' } } },
        {
          booking: {
            bookingReference: { contains: search, mode: 'insensitive' },
          },
        },
      ];
    }

    const [total, reviews] = await this.prisma.$transaction([
      this.prisma.review.count({ where }),
      this.prisma.review.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          rating: true,
          title: true,
          comment: true,
          response: true,
          respondedAt: true,
          isVisible: true,
          createdAt: true,
          updatedAt: true,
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
              slug: true,
              city: true,
              country: true,
            },
          },
          booking: {
            select: {
              id: true,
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
      }),
    ]);

    return {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      items: reviews,
    };
  }

  async getById(reviewId: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
      include: {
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
        booking: {
          select: {
            id: true,
            bookingReference: true,
            status: true,
            checkInDate: true,
            checkOutDate: true,
            totalAmountMinor: true,
            currency: true,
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

    if (!review) {
      throw new NotFoundException('Review not found.');
    }

    return review;
  }

  async setVisibility(reviewId: string, isVisible: boolean): Promise<Review> {
    const existing = await this.prisma.review.findUnique({
      where: { id: reviewId },
      select: { id: true },
    });

    if (!existing) {
      throw new NotFoundException('Review not found.');
    }

    return this.prisma.review.update({
      where: { id: reviewId },
      data: { isVisible },
    });
  }
}
