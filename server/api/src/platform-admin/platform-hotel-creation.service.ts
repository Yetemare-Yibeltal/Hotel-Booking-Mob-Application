import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';

import { HotelStatus, Prisma } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export type CreatePlatformHotelInput = {
  name: string;
  country: string;
  city: string;
  address: string;
  description: string;
  phone: string;
  nameAm?: string;
  slug?: string;
  descriptionAm?: string;
  region?: string;
  latitude?: number;
  longitude?: number;
  email?: string;
  checkInTime?: string;
  checkOutTime?: string;
  currency?: string;
};

@Injectable()
export class PlatformHotelCreationService {
  constructor(private readonly prisma: PrismaService) {}

  private clean(value?: string): string | undefined {
    const cleaned = value?.trim();
    return cleaned || undefined;
  }

  private required(value: string | undefined, label: string): string {
    const cleaned = this.clean(value);

    if (!cleaned) {
      throw new BadRequestException(`${label} is required.`);
    }

    return cleaned;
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
    const name = this.required(input.name, 'Official hotel name');
    const country = this.required(input.country, 'Country').toUpperCase();
    const city = this.required(input.city, 'City');
    const address = this.required(input.address, 'Full address');
    const description = this.required(input.description, 'Hotel description');
    const phone = this.required(input.phone, 'Official phone number');

    if (!/^[A-Z]{2}$/.test(country)) {
      throw new BadRequestException('Country must be a two-letter ISO country code, such as ET.');
    }

    const requestedSlug = this.clean(input.slug);
    const baseSlug = this.makeSlug(requestedSlug || name);

    if (!baseSlug) {
      throw new BadRequestException('A valid hotel name or slug is required.');
    }

    this.validateCoordinates(input.latitude, input.longitude);

    const currency = (this.clean(input.currency) || 'ETB').toUpperCase();

    if (!/^[A-Z]{3}$/.test(currency)) {
      throw new BadRequestException('Currency must be a three-letter currency code.');
    }

    const email = this.clean(input.email);

    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new BadRequestException('Please provide a valid hotel email.');
    }

    const checkInTime = this.clean(input.checkInTime) || '14:00';
    const checkOutTime = this.clean(input.checkOutTime) || '12:00';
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
      country,
      city,
      address,
      description,
      phone,
      status: HotelStatus.DRAFT,
      currency,
      checkInTime,
      checkOutTime,
      ...(this.clean(input.nameAm) ? { nameAm: this.clean(input.nameAm) } : {}),
      ...(this.clean(input.descriptionAm)
        ? { descriptionAm: this.clean(input.descriptionAm) }
        : {}),
      ...(this.clean(input.region) ? { region: this.clean(input.region) } : {}),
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
          description: true,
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
        },
      });

      return {
        message: 'Hotel registered successfully. It is saved as a draft.',
        hotel: {
          ...hotel,
          latitude: hotel.latitude?.toNumber() ?? null,
          longitude: hotel.longitude?.toNumber() ?? null,
        },
      };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('A hotel with the same unique information already exists.');
      }

      throw error;
    }
  }
}
