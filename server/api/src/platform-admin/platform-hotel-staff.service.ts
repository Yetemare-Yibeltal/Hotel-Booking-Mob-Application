import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HotelRole } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export type PlatformHotelStaffQuery = { q?: string };
export type AssignPlatformHotelStaffInput = {
  userId: string;
  role: HotelRole;
};

@Injectable()
export class PlatformHotelStaffService {
  constructor(private readonly prisma: PrismaService) {}

  async list(hotelId: string) {
    const hotel = await this.prisma.hotel.findFirst({
      where: { id: hotelId, deletedAt: null },
      select: { id: true },
    });
    if (!hotel) throw new NotFoundException('Hotel not found.');

    return this.prisma.hotelMembership.findMany({
      where: { hotelId },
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
    });
  }

  async searchUsers(hotelId: string, query: PlatformHotelStaffQuery) {
    const hotel = await this.prisma.hotel.findFirst({
      where: { id: hotelId, deletedAt: null },
      select: { id: true },
    });
    if (!hotel) throw new NotFoundException('Hotel not found.');

    const search = query.q?.trim();
    if (!search || search.length < 2) return [];

    const users = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        isActive: true,
        OR: [
          { fullName: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
        ],
      },
      take: 20,
      orderBy: { fullName: 'asc' },
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
        hotelMemberships: {
          where: { hotelId },
          select: { id: true, role: true, isActive: true },
        },
      },
    });

    return users.map(({ hotelMemberships, ...user }) => ({
      ...user,
      membership: hotelMemberships[0] ?? null,
    }));
  }

  async assign(hotelId: string, input: AssignPlatformHotelStaffInput) {
    const hotel = await this.prisma.hotel.findFirst({
      where: { id: hotelId, deletedAt: null },
      select: { id: true },
    });
    if (!hotel) throw new NotFoundException('Hotel not found.');

    if (!Object.values(HotelRole).includes(input.role)) {
      throw new BadRequestException('Invalid hotel staff role.');
    }

    const user = await this.prisma.user.findFirst({
      where: { id: input.userId, deletedAt: null, isActive: true },
      select: { id: true },
    });
    if (!user) throw new NotFoundException('Active user not found.');

    const existing = await this.prisma.hotelMembership.findUnique({
      where: {
        userId_hotelId: { userId: input.userId, hotelId },
      },
      select: { id: true, isActive: true },
    });

    if (existing?.isActive) {
      throw new ConflictException(
        'This user is already an active member of the hotel.',
      );
    }

    if (existing) {
      return this.prisma.hotelMembership.update({
        where: { id: existing.id },
        data: { role: input.role, isActive: true },
        include: {
          user: {
            select: { id: true, fullName: true, email: true, phone: true },
          },
        },
      });
    }

    return this.prisma.hotelMembership.create({
      data: {
        hotelId,
        userId: input.userId,
        role: input.role,
        isActive: true,
      },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true },
        },
      },
    });
  }

  async setActive(
    hotelId: string,
    membershipId: string,
    isActive: boolean,
  ) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        id: membershipId,
        hotelId,
        hotel: { deletedAt: null },
      },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });
    if (!membership) {
      throw new NotFoundException('Hotel staff membership not found.');
    }

    if (
      membership.role === HotelRole.HOTEL_OWNER &&
      membership.isActive &&
      !isActive
    ) {
      const activeOwners = await this.prisma.hotelMembership.count({
        where: {
          hotelId,
          role: HotelRole.HOTEL_OWNER,
          isActive: true,
        },
      });

      if (activeOwners <= 1) {
        throw new ConflictException(
          'The last active hotel owner cannot be deactivated.',
        );
      }
    }

    return this.prisma.hotelMembership.update({
      where: { id: membership.id },
      data: { isActive },
      include: {
        user: {
          select: { id: true, fullName: true, email: true, phone: true },
        },
      },
    });
  }
}
