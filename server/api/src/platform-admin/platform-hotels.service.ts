import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { HotelStatus, Prisma } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export type PlatformHotelQuery = {
  page?: string;
  limit?: string;
  q?: string;
  status?: string;
};

export type PlatformHotelApplicationsQuery = {
  page?: string;
  limit?: string;
  q?: string;
  status?: string;
};

const applicationStatuses: HotelStatus[] = [
  HotelStatus.DRAFT,
  HotelStatus.PENDING_APPROVAL,
  HotelStatus.APPROVED,
  HotelStatus.REJECTED,
];

@Injectable()
export class PlatformHotelsService {
  constructor(private readonly prisma: PrismaService) {}

  private pagination(query: { page?: string; limit?: string }) {
    const parsedPage = Number.parseInt(query.page ?? '1', 10);
    const parsedLimit = Number.parseInt(query.limit ?? '20', 10);

    const page =
      Number.isSafeInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit =
      Number.isSafeInteger(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 100)
        : 20;

    return { page, limit, skip: (page - 1) * limit };
  }

  async list(query: PlatformHotelQuery) {
    const { page, limit, skip } = this.pagination(query);

    const where: Prisma.HotelWhereInput = {
      deletedAt: null,
    };

    if (query.status && Object.values(HotelStatus).includes(query.status as HotelStatus)) {
      where.status = query.status as HotelStatus;
    }

    const search = query.q?.trim();

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await this.prisma.$transaction([
      this.prisma.hotel.count({ where }),
      this.prisma.hotel.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          slug: true,
          name: true,
          nameAm: true,
          status: true,
          address: true,
          city: true,
          region: true,
          country: true,
          phone: true,
          email: true,
          currency: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              memberships: true,
              rooms: true,
              roomTypes: true,
              bookings: true,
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
      items: items.map((hotel) => ({
        id: hotel.id,
        slug: hotel.slug,
        name: hotel.name,
        nameAm: hotel.nameAm,
        status: hotel.status,
        address: hotel.address,
        city: hotel.city,
        region: hotel.region,
        country: hotel.country,
        phone: hotel.phone,
        email: hotel.email,
        currency: hotel.currency,
        createdAt: hotel.createdAt,
        updatedAt: hotel.updatedAt,
        counts: {
          staff: hotel._count.memberships,
          rooms: hotel._count.rooms,
          roomTypes: hotel._count.roomTypes,
          bookings: hotel._count.bookings,
        },
      })),
    };
  }

  async listApplications(query: PlatformHotelApplicationsQuery) {
    const { page, limit, skip } = this.pagination(query);

    const where: Prisma.HotelWhereInput = {
      deletedAt: null,
      status: {
        in: applicationStatuses,
      },
    };

    if (query.status && applicationStatuses.includes(query.status as HotelStatus)) {
      where.status = query.status as HotelStatus;
    }

    const search = query.q?.trim();

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { city: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [total, items, statusCounts] = await this.prisma.$transaction([
      this.prisma.hotel.count({ where }),
      this.prisma.hotel.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        select: {
          id: true,
          slug: true,
          name: true,
          nameAm: true,
          status: true,
          address: true,
          city: true,
          region: true,
          country: true,
          phone: true,
          email: true,
          currency: true,
          createdAt: true,
          updatedAt: true,
          _count: {
            select: {
              memberships: true,
              rooms: true,
              roomTypes: true,
            },
          },
        },
      }),
      this.prisma.hotel.groupBy({
        by: ['status'],
        where: {
          deletedAt: null,
          status: { in: applicationStatuses },
        },
        _count: {
          _all: true,
        },
      }),
    ]);

    return {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      statusCounts: statusCounts.map((item) => ({
        status: item.status,
        count: item._count._all,
      })),
      items: items.map((hotel) => ({
        id: hotel.id,
        slug: hotel.slug,
        name: hotel.name,
        nameAm: hotel.nameAm,
        status: hotel.status,
        address: hotel.address,
        city: hotel.city,
        region: hotel.region,
        country: hotel.country,
        phone: hotel.phone,
        email: hotel.email,
        currency: hotel.currency,
        createdAt: hotel.createdAt,
        updatedAt: hotel.updatedAt,
        counts: {
          staff: hotel._count.memberships,
          rooms: hotel._count.rooms,
          roomTypes: hotel._count.roomTypes,
        },
      })),
    };
  }

  async getApplicationById(hotelId: string) {
    const hotel = await this.prisma.hotel.findFirst({
      where: {
        id: hotelId,
        deletedAt: null,
        status: { in: applicationStatuses },
      },
      select: {
        id: true,
        slug: true,
        name: true,
        nameAm: true,
        description: true,
        descriptionAm: true,
        status: true,
        address: true,
        city: true,
        region: true,
        country: true,
        latitude: true,
        longitude: true,
        phone: true,
        email: true,
        checkInTime: true,
        checkOutTime: true,
        currency: true,
        createdAt: true,
        updatedAt: true,
        memberships: {
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            role: true,
            isActive: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
                isActive: true,
              },
            },
          },
        },
        _count: {
          select: {
            memberships: true,
            rooms: true,
            roomTypes: true,
            bookings: true,
            amenities: true,
            galleryImages: true,
          },
        },
      },
    });

    if (!hotel) {
      throw new NotFoundException('Hotel application not found.');
    }

    return {
      ...hotel,
      latitude: hotel.latitude === null ? null : Number(hotel.latitude),
      longitude: hotel.longitude === null ? null : Number(hotel.longitude),
      counts: {
        staff: hotel._count.memberships,
        rooms: hotel._count.rooms,
        roomTypes: hotel._count.roomTypes,
        bookings: hotel._count.bookings,
        amenities: hotel._count.amenities,
        galleryImages: hotel._count.galleryImages,
      },
    };
  }

  private async changeApplicationStatus(
    hotelId: string,
    nextStatus: 'APPROVED' | 'REJECTED',
  ) {
    const result = await this.prisma.hotel.updateMany({
      where: {
        id: hotelId,
        deletedAt: null,
        status: HotelStatus.PENDING_APPROVAL,
      },
      data: {
        status: nextStatus,
      },
    });

    if (result.count === 0) {
      const hotel = await this.prisma.hotel.findFirst({
        where: {
          id: hotelId,
          deletedAt: null,
        },
        select: {
          id: true,
          status: true,
        },
      });

      if (!hotel) {
        throw new NotFoundException('Hotel application not found.');
      }

      throw new ConflictException(
        `This application cannot be ${nextStatus.toLowerCase()} because its current status is ${hotel.status}. Only pending applications can be reviewed.`,
      );
    }

    return this.getApplicationById(hotelId);
  }

  async approveApplication(hotelId: string) {
    return this.changeApplicationStatus(hotelId, HotelStatus.APPROVED);
  }

  async rejectApplication(hotelId: string) {
    return this.changeApplicationStatus(hotelId, HotelStatus.REJECTED);
  }

  async getById(hotelId: string) {
    const hotel = await this.prisma.hotel.findFirst({
      where: {
        id: hotelId,
        deletedAt: null,
      },
      select: {
        id: true,
        slug: true,
        name: true,
        nameAm: true,
        description: true,
        descriptionAm: true,
        status: true,
        address: true,
        city: true,
        region: true,
        country: true,
        latitude: true,
        longitude: true,
        phone: true,
        email: true,
        checkInTime: true,
        checkOutTime: true,
        currency: true,
        createdAt: true,
        updatedAt: true,
        memberships: {
          where: { isActive: true },
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            role: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                phone: true,
                isActive: true,
              },
            },
          },
        },
        _count: {
          select: {
            memberships: true,
            rooms: true,
            roomTypes: true,
            bookings: true,
            amenities: true,
            galleryImages: true,
            reviews: true,
          },
        },
      },
    });

    if (!hotel) {
      throw new NotFoundException('Hotel not found.');
    }

    return {
      ...hotel,
      latitude: hotel.latitude === null ? null : Number(hotel.latitude),
      longitude: hotel.longitude === null ? null : Number(hotel.longitude),
      counts: {
        staff: hotel._count.memberships,
        rooms: hotel._count.rooms,
        roomTypes: hotel._count.roomTypes,
        bookings: hotel._count.bookings,
        amenities: hotel._count.amenities,
        galleryImages: hotel._count.galleryImages,
        reviews: hotel._count.reviews,
      },
      memberships: hotel.memberships,
    };
  }
}
