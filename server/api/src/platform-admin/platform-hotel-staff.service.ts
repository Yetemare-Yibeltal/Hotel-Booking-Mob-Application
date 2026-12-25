import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HotelRole } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { PlatformAuditLogService } from './platform-audit-log.service';

export type PlatformHotelStaffQuery = { q?: string };

export type AssignPlatformHotelStaffInput = {
  userId: string;
  role: HotelRole;
};

@Injectable()
export class PlatformHotelStaffService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: PlatformAuditLogService,
  ) {}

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

  async assign(hotelId: string, input: AssignPlatformHotelStaffInput, actorUserId: string) {
    return this.prisma.$transaction(async (tx) => {
      const hotel = await tx.hotel.findFirst({
        where: { id: hotelId, deletedAt: null },
        select: { id: true },
      });

      if (!hotel) throw new NotFoundException('Hotel not found.');

      if (!Object.values(HotelRole).includes(input.role)) {
        throw new BadRequestException('Invalid hotel staff role.');
      }

      const user = await tx.user.findFirst({
        where: {
          id: input.userId,
          deletedAt: null,
          isActive: true,
        },
        select: { id: true },
      });

      if (!user) throw new NotFoundException('Active user not found.');

      const existing = await tx.hotelMembership.findUnique({
        where: {
          userId_hotelId: { userId: input.userId, hotelId },
        },
        select: {
          id: true,
          role: true,
          isActive: true,
        },
      });

      if (existing?.isActive) {
        throw new ConflictException('This user is already an active member of the hotel.');
      }

      const membership = existing
        ? await tx.hotelMembership.update({
            where: { id: existing.id },
            data: { role: input.role, isActive: true },
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  phone: true,
                },
              },
            },
          })
        : await tx.hotelMembership.create({
            data: {
              hotelId,
              userId: input.userId,
              role: input.role,
              isActive: true,
            },
            include: {
              user: {
                select: {
                  id: true,
                  fullName: true,
                  email: true,
                  phone: true,
                },
              },
            },
          });

      await this.auditLog.record(
        {
          actorUserId,
          hotelId,
          action: existing ? 'HOTEL_STAFF_REACTIVATED' : 'HOTEL_STAFF_ASSIGNED',
          entityType: 'HOTEL_MEMBERSHIP',
          entityId: membership.id,
          metadata: {
            targetUserId: input.userId,
            role: input.role,
            previousRole: existing?.role ?? null,
            previousIsActive: existing?.isActive ?? null,
            isActive: true,
          },
        },
        tx,
      );

      return membership;
    });
  }

  async setActive(hotelId: string, membershipId: string, isActive: boolean, actorUserId: string) {
    return this.prisma.$transaction(async (tx) => {
      const membership = await tx.hotelMembership.findFirst({
        where: {
          id: membershipId,
          hotelId,
          hotel: { deletedAt: null },
        },
        select: {
          id: true,
          userId: true,
          role: true,
          isActive: true,
        },
      });

      if (!membership) {
        throw new NotFoundException('Hotel staff membership not found.');
      }

      if (membership.role === HotelRole.HOTEL_OWNER && membership.isActive && !isActive) {
        const activeOwners = await tx.hotelMembership.count({
          where: {
            hotelId,
            role: HotelRole.HOTEL_OWNER,
            isActive: true,
          },
        });

        if (activeOwners <= 1) {
          throw new ConflictException('The last active hotel owner cannot be deactivated.');
        }
      }

      const updated = await tx.hotelMembership.update({
        where: { id: membership.id },
        data: { isActive },
        include: {
          user: {
            select: {
              id: true,
              fullName: true,
              email: true,
              phone: true,
            },
          },
        },
      });

      if (membership.isActive !== isActive) {
        await this.auditLog.record(
          {
            actorUserId,
            hotelId,
            action: isActive ? 'HOTEL_STAFF_ACTIVATED' : 'HOTEL_STAFF_DEACTIVATED',
            entityType: 'HOTEL_MEMBERSHIP',
            entityId: membership.id,
            metadata: {
              targetUserId: membership.userId,
              role: membership.role,
              previousIsActive: membership.isActive,
              isActive,
            },
          },
          tx,
        );
      }

      return updated;
    });
  }
}
