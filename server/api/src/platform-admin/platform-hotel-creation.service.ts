import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';

import { HotelStatus, Prisma } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export type CreatePlatformHotelInput = {
  name: string;
  nameAm?: string;
  slug?: string;
  description?: string;
  descriptionAm?: string;
  address?: string;
  city?: string;
  region?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  phone?: string;
  email?: string;
  checkInTime?: string;
  checkOutTime?: string;
  currency?: string;
};

@Injectable()
export class PlatformHotelCreationService {
  constructor(private readonly prisma: PrismaService) {}

  private cleanOptional(value?: string): string | undefined {
    const cleaned = value?.trim();
    return cleaned || undefined;
  }

  private makeSlug(value: string): string {
    return value
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  private validateCoordinates(latitude?: number, longitude?: number): void {
    if (latitude !== undefined) {
      if (!Number.isFinite(latitude) || latitude < -90 || latitude > 90) {
        throw new BadRequestException('Latitude must be between -90 and 90.');
      }
    }

    if (longitude !== undefined) {
      if (!Number.isFinite(longitude) || longitude < -180 || longitude > 180) {
        throw new BadRequestException('Longitude must be between -180 and 180.');
      }
    }

    if (
      (latitude === undefined && longitude !== undefined) ||
      (latitude !== undefined && longitude === undefined)
    ) {
      throw new BadRequestException('Latitude and longitude must be provided together.');
    }
  }

  async create(input: CreatePlatformHotelInput) {
    const name = this.cleanOptional(input.name);

    if (!name) {
      throw new BadRequestException('Hotel name is required.');
    }

    const requestedSlug = this.cleanOptional(input.slug);
    const baseSlug = this.makeSlug(requestedSlug || name);

    if (!baseSlug) {
      throw new BadRequestException('A valid hotel name or slug is required.');
    }

    this.validateCoordinates(input.latitude, input.longitude);

    const currency = (this.cleanOptional(input.currency) || 'ETB').toUpperCase();

    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new BadRequestException('Currency must be a valid three-letter currency code.');
    }

    const country = (this.cleanOptional(input.country) || 'ET').toUpperCase();

    if (!/^[A-Z]{2}$/.test(country)) {
      throw new BadRequestException('Country must be a two-letter country code.');
    }

    const email = this.cleanOptional(input.email);

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Please provide a valid hotel email.');
    }

    const checkInTime = this.cleanOptional(input.checkInTime) || '14:00';
    const checkOutTime = this.cleanOptional(input.checkOutTime) || '12:00';

    const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/;

    if (!timePattern.test(checkInTime) || !timePattern.test(checkOutTime)) {
      throw new BadRequestException('Check-in and check-out times must use HH:mm format.');
    }

    let slug = baseSlug;
    let suffix = 2;

    while (await this.prisma.hotel.findUnique({ where: { slug } })) {
      if (requestedSlug) {
        throw new ConflictException(`The hotel slug "${slug}" is already in use.`);
      }

      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    const data: Prisma.HotelCreateInput = {
      slug,
      name,
      status: HotelStatus.DRAFT,
      country,
      currency,
      checkInTime,
      checkOutTime,
      ...(this.cleanOptional(input.nameAm) ? { nameAm: this.cleanOptional(input.nameAm) } : {}),
      ...(this.cleanOptional(input.description)
        ? { description: this.cleanOptional(input.description) }
        : {}),
      ...(this.cleanOptional(input.descriptionAm)
        ? { descriptionAm: this.cleanOptional(input.descriptionAm) }
        : {}),
      ...(this.cleanOptional(input.address) ? { address: this.cleanOptional(input.address) } : {}),
      ...(this.cleanOptional(input.city) ? { city: this.cleanOptional(input.city) } : {}),
      ...(this.cleanOptional(input.region) ? { region: this.cleanOptional(input.region) } : {}),
      ...(this.cleanOptional(input.phone) ? { phone: this.cleanOptional(input.phone) } : {}),
      ...(email ? { email } : {}),
      ...(input.latitude !== undefined ? { latitude: new Prisma.Decimal(input.latitude) } : {}),
      ...(input.longitude !== undefined ? { longitude: new Prisma.Decimal(input.longitude) } : {}),
    };

    try {
      const hotel = await this.prisma.hotel.create({
        data,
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
          checkInTime: true,
          checkOutTime: true,
          currency: true,
          createdAt: true,
        },
      });

      return {
        message: 'Hotel registered successfully. It is saved as a draft.',
        hotel,
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('A hotel with the same unique information already exists.');
      }

      throw error;
    }
  }
}
