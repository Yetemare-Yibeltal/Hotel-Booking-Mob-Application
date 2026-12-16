import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export interface PlatformCustomersQuery {
  page?: number;
  limit?: number;
  q?: string;
  status?: string;
}

@Injectable()
export class PlatformCustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PlatformCustomersQuery = {}) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const search = query.q?.trim();
    const status = query.status?.trim().toLowerCase();

    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      roles: {
        some: {
          role: {
            code: 'CUSTOMER',
          },
        },
      },
    };

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (status === 'active') {
      where.isActive = true;
    } else if (status === 'inactive') {
      where.isActive = false;
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          fullName: true,
          email: true,
          phone: true,
          isActive: true,
          preferredLanguage: true,
          emailVerifiedAt: true,
          phoneVerifiedAt: true,
          createdAt: true,
          _count: {
            select: {
              bookings: true,
            },
          },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      items,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getById(id: string) {
    return this.prisma.user.findFirst({
      where: {
        id,
        deletedAt: null,
        roles: {
          some: {
            role: {
              code: 'CUSTOMER',
            },
          },
        },
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        isActive: true,
        preferredLanguage: true,
        emailVerifiedAt: true,
        phoneVerifiedAt: true,
        createdAt: true,
        updatedAt: true,
        bookings: {
          orderBy: { createdAt: 'desc' },
          take: 10,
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
                slug: true,
              },
            },
          },
        },
        _count: {
          select: {
            bookings: true,
          },
        },
      },
    });
  }
}
