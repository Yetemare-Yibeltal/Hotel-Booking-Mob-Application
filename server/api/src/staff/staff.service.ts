import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HotelRole, Prisma } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { CreateHotelStaffDto } from './dto/create-hotel-staff.dto';
import { UpdateHotelStaffDto } from './dto/update-hotel-staff.dto';

const MANAGER_ROLES: HotelRole[] = [HotelRole.HOTEL_OWNER, HotelRole.HOTEL_MANAGER];

@Injectable()
export class StaffService {
  constructor(private readonly prisma: PrismaService) {}

  private async authorizeManager(userId: string, hotelId: string) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        hotel: { deletedAt: null },
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!membership || !MANAGER_ROLES.includes(membership.role)) {
      throw new ForbiddenException('Only active hotel owners and managers can manage hotel staff.');
    }

    return membership;
  }

  async findAllForHotel(userId: string, hotelId: string) {
    await this.authorizeManager(userId, hotelId);

    return this.prisma.hotelMembership.findMany({
      where: {
        hotelId,
        user: {
          deletedAt: null,
        },
      },
      orderBy: [{ role: 'asc' }, { createdAt: 'desc' }],
      select: {
        id: true,
        hotelId: true,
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
            createdAt: true,
          },
        },
      },
    });
  }

  async addStaff(userId: string, hotelId: string, input: CreateHotelStaffDto) {
    const manager = await this.authorizeManager(userId, hotelId);

    if (input.role === HotelRole.HOTEL_OWNER) {
      throw new ForbiddenException(
        'Hotel owner assignments require a separate ownership transfer process.',
      );
    }

    if (
      manager.role === HotelRole.HOTEL_MANAGER &&
      input.role === HotelRole.HOTEL_MANAGER
    ) {
      throw new ForbiddenException(
        'Only the hotel owner can assign the hotel manager role.',
      );
    }

    const email = input.email?.trim().toLowerCase();
    const phone = input.phone?.trim();

    if (!email && !phone) {
      throw new BadRequestException('Provide an email address or phone number.');
    }

    if (email && phone) {
      throw new BadRequestException('Provide either an email address or phone number, not both.');
    }

    const account = await this.prisma.user.findFirst({
      where: {
        ...(email ? { email } : { phone }),
        deletedAt: null,
        isActive: true,
      },
      select: {
        id: true,
      },
    });

    if (!account) {
      throw new NotFoundException('No active registered user was found with those details.');
    }

    const existing = await this.prisma.hotelMembership.findUnique({
      where: {
        userId_hotelId: {
          userId: account.id,
          hotelId,
        },
      },
      select: {
        id: true,
        role: true,
        isActive: true,
      },
    });

    if (existing?.role === HotelRole.HOTEL_OWNER) {
      throw new ForbiddenException(
        'The hotel owner membership cannot be modified through staff management.',
      );
    }

    if (existing?.isActive) {
      throw new ConflictException('This user is already an active member of the hotel.');
    }

    if (existing) {
      return this.prisma.hotelMembership.update({
        where: { id: existing.id },
        data: {
          role: input.role,
          isActive: true,
        },
        select: {
          id: true,
          hotelId: true,
          role: true,
          isActive: true,
          createdAt: true,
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
    }

    try {
      return await this.prisma.hotelMembership.create({
        data: {
          userId: account.id,
          hotelId,
          role: input.role,
          isActive: true,
        },
        select: {
          id: true,
          hotelId: true,
          role: true,
          isActive: true,
          createdAt: true,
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
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('This user already has a membership at this hotel.');
      }

      throw error;
    }
  }

  async updateStaff(
    userId: string,
    hotelId: string,
    membershipId: string,
    input: UpdateHotelStaffDto,
  ) {
    const manager = await this.authorizeManager(userId, hotelId);

    if (input.role === undefined && input.isActive === undefined) {
      throw new BadRequestException('Provide a role or membership status to update.');
    }

    if (input.role === HotelRole.HOTEL_OWNER) {
      throw new ForbiddenException(
        'Hotel owner assignments require a separate ownership transfer process.',
      );
    }

    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        id: membershipId,
        hotelId,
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

    if (membership.role === HotelRole.HOTEL_OWNER) {
      throw new ForbiddenException(
        'The hotel owner membership cannot be modified through staff management.',
      );
    }

    if (manager.role === HotelRole.HOTEL_MANAGER) {
      if (input.role === HotelRole.HOTEL_MANAGER) {
        throw new ForbiddenException('Only the hotel owner can assign the hotel manager role.');
      }

      if (membership.role === HotelRole.HOTEL_MANAGER) {
        throw new ForbiddenException('Only the hotel owner can modify another hotel manager.');
      }
    }

    if (membership.userId === userId && input.isActive === false) {
      throw new ForbiddenException('You cannot deactivate your own hotel membership.');
    }

    return this.prisma.hotelMembership.update({
      where: {
        id: membership.id,
      },
      data: {
        ...(input.role !== undefined ? { role: input.role } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
      },
      select: {
        id: true,
        hotelId: true,
        role: true,
        isActive: true,
        createdAt: true,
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
  }
}
