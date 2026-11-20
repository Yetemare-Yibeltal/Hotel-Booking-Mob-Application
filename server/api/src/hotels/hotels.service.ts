import { Injectable, NotFoundException } from '@nestjs/common';
import type { Prisma } from '../generated/prisma';
import { AppLanguage, localized } from '../common/utils/language.util';
import { PrismaService } from '../prisma/prisma.service';
import type { ListHotelsQueryDto } from './dto/list-hotels.query.dto';

const DEFAULT_LIMIT = 10;

@Injectable()
export class HotelsService {
  constructor(private readonly prisma: PrismaService) {}

  // Customers can only see hotels that are ACTIVE (approved and published) and not deleted.
  async list(query: ListHotelsQueryDto, language: AppLanguage) {
    const page = query.page ?? 1;
    const limit = query.limit ?? DEFAULT_LIMIT;

    const where: Prisma.HotelWhereInput = { status: 'ACTIVE', deletedAt: null };
    if (query.city) {
      where.city = { equals: query.city.trim(), mode: 'insensitive' };
    }
    if (query.q) {
      const text = query.q.trim();
      where.OR = [
        { name: { contains: text, mode: 'insensitive' } },
        { nameAm: { contains: text, mode: 'insensitive' } },
        { city: { contains: text, mode: 'insensitive' } },
      ];
    }

    const orderBy: Prisma.HotelOrderByWithRelationInput =
      query.sort === 'newest' ? { createdAt: 'desc' } : { name: 'asc' };

    const [total, hotels] = await this.prisma.$transaction([
      this.prisma.hotel.count({ where }),
      this.prisma.hotel.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        select: {
          id: true,
          slug: true,
          name: true,
          nameAm: true,
          description: true,
          descriptionAm: true,
          city: true,
          region: true,
          country: true,
          latitude: true,
          longitude: true,
          currency: true,
          roomTypes: { where: { isActive: true }, select: { basePriceMinor: true } },
        },
      }),
    ]);

    return {
      language,
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      items: hotels.map((hotel) => {
        const prices = hotel.roomTypes.map((roomType) => roomType.basePriceMinor);
        return {
          id: hotel.id,
          slug: hotel.slug,
          name: localized(hotel.name, hotel.nameAm, language),
          description: localized(hotel.description, hotel.descriptionAm, language),
          city: hotel.city,
          region: hotel.region,
          country: hotel.country,
          latitude: hotel.latitude === null ? null : Number(hotel.latitude),
          longitude: hotel.longitude === null ? null : Number(hotel.longitude),
          currency: hotel.currency,
          // Lowest nightly price in santim (100 santim = 1 ETB), or null if no room type is published.
          priceFromMinor: prices.length > 0 ? Math.min(...prices) : null,
          roomTypeCount: prices.length,
        };
      }),
    };
  }

  async findBySlug(slug: string, language: AppLanguage) {
    const hotel = await this.prisma.hotel.findFirst({
      where: { slug, status: 'ACTIVE', deletedAt: null },
      select: {
        id: true,
        slug: true,
        name: true,
        nameAm: true,
        description: true,
        descriptionAm: true,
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
        roomTypes: {
          where: { isActive: true },
          orderBy: { basePriceMinor: 'asc' },
          select: {
            id: true,
            name: true,
            nameAm: true,
            description: true,
            descriptionAm: true,
            basePriceMinor: true,
            currency: true,
            maxAdults: true,
            maxChildren: true,
            bedConfig: true,
            sizeSqm: true,
          },
        },
      },
    });

    // A draft or suspended hotel looks exactly like a hotel that does not exist.
    if (!hotel) {
      throw new NotFoundException('Hotel not found');
    }

    return {
      language,
      id: hotel.id,
      slug: hotel.slug,
      name: localized(hotel.name, hotel.nameAm, language),
      description: localized(hotel.description, hotel.descriptionAm, language),
      address: hotel.address,
      city: hotel.city,
      region: hotel.region,
      country: hotel.country,
      latitude: hotel.latitude === null ? null : Number(hotel.latitude),
      longitude: hotel.longitude === null ? null : Number(hotel.longitude),
      phone: hotel.phone,
      email: hotel.email,
      checkInTime: hotel.checkInTime,
      checkOutTime: hotel.checkOutTime,
      currency: hotel.currency,
      roomTypes: hotel.roomTypes.map((roomType) => ({
        id: roomType.id,
        name: localized(roomType.name, roomType.nameAm, language),
        description: localized(roomType.description, roomType.descriptionAm, language),
        basePriceMinor: roomType.basePriceMinor,
        currency: roomType.currency,
        maxAdults: roomType.maxAdults,
        maxChildren: roomType.maxChildren,
        maxGuests: roomType.maxAdults + roomType.maxChildren,
        bedConfig: roomType.bedConfig,
        sizeSqm: roomType.sizeSqm,
      })),
    };
  }
}
