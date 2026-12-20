import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HotelRole, RoomStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export interface CreateRoomInput {
  roomTypeId: string;
  roomNumber: string;
  floor?: number | null;
}

export interface UpdateRoomInput {
  roomTypeId?: string;
  roomNumber?: string;
  floor?: number | null;
}

export interface FindRoomsInput {
  roomTypeId?: string;
  status?: RoomStatus;
}

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  private async authorizeHotelStaff(userId: string, hotelId: string, allowedRoles?: HotelRole[]) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        ...(allowedRoles ? { role: { in: allowedRoles } } : {}),
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have permission to access rooms for this hotel.');
    }

    return membership;
  }

  private validateRoomNumber(roomNumber: string) {
    if (typeof roomNumber !== 'string' || !roomNumber.trim()) {
      throw new BadRequestException('Room number cannot be empty.');
    }

    if (roomNumber.trim().length > 30) {
      throw new BadRequestException('Room number cannot exceed 30 characters.');
    }
  }

  private validateFloor(floor?: number | null) {
    if (
      floor !== undefined &&
      floor !== null &&
      (!Number.isSafeInteger(floor) || Math.abs(floor) > 1000)
    ) {
      throw new BadRequestException('Floor must be a valid whole number between -1000 and 1000.');
    }
  }

  private async ensureRoomTypeBelongsToHotel(hotelId: string, roomTypeId: string) {
    const roomType = await this.prisma.roomType.findFirst({
      where: {
        id: roomTypeId,
        hotelId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
      },
    });

    if (!roomType) {
      throw new NotFoundException('An active room type with this ID was not found for this hotel.');
    }

    return roomType;
  }

  async findAllForHotel(userId: string, hotelId: string, filters: FindRoomsInput = {}) {
    await this.authorizeHotelStaff(userId, hotelId);

    return this.prisma.room.findMany({
      where: {
        hotelId,
        ...(filters.roomTypeId ? { roomTypeId: filters.roomTypeId } : {}),
        ...(filters.status ? { status: filters.status } : {}),
      },
      include: {
        roomType: {
          select: {
            id: true,
            name: true,
            nameAm: true,
            basePriceMinor: true,
            currency: true,
            maxAdults: true,
            maxChildren: true,
            bedConfig: true,
            sizeSqm: true,
          },
        },
      },
      orderBy: [{ floor: 'asc' }, { roomNumber: 'asc' }],
    });
  }

  async findOneForHotel(userId: string, hotelId: string, roomId: string) {
    await this.authorizeHotelStaff(userId, hotelId);

    const room = await this.prisma.room.findFirst({
      where: {
        id: roomId,
        hotelId,
      },
      include: {
        roomType: {
          select: {
            id: true,
            name: true,
            nameAm: true,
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

    if (!room) {
      throw new NotFoundException('Room not found for this hotel.');
    }

    return room;
  }

  async createForHotel(userId: string, hotelId: string, input: CreateRoomInput) {
    await this.authorizeHotelStaff(userId, hotelId, [
      HotelRole.HOTEL_OWNER,
      HotelRole.HOTEL_MANAGER,
    ]);

    this.validateRoomNumber(input.roomNumber);
    this.validateFloor(input.floor);

    await this.ensureRoomTypeBelongsToHotel(hotelId, input.roomTypeId);

    const roomNumber = input.roomNumber.trim();

    const existingRoom = await this.prisma.room.findFirst({
      where: {
        hotelId,
        roomNumber: {
          equals: roomNumber,
          mode: 'insensitive',
        },
      },
      select: {
        id: true,
      },
    });

    if (existingRoom) {
      throw new ConflictException('A room with this number already exists in this hotel.');
    }

    return this.prisma.room.create({
      data: {
        hotelId,
        roomTypeId: input.roomTypeId,
        roomNumber,
        floor: input.floor ?? null,
      },
      include: {
        roomType: {
          select: {
            id: true,
            name: true,
            nameAm: true,
            basePriceMinor: true,
            currency: true,
          },
        },
      },
    });
  }

  async updateForHotel(userId: string, hotelId: string, roomId: string, input: UpdateRoomInput) {
    await this.authorizeHotelStaff(userId, hotelId, [
      HotelRole.HOTEL_OWNER,
      HotelRole.HOTEL_MANAGER,
    ]);

    const existingRoom = await this.prisma.room.findFirst({
      where: {
        id: roomId,
        hotelId,
      },
    });

    if (!existingRoom) {
      throw new NotFoundException('Room not found for this hotel.');
    }

    if (
      existingRoom.status === RoomStatus.OCCUPIED ||
      existingRoom.status === RoomStatus.RESERVED
    ) {
      throw new BadRequestException(
        'Room details cannot be changed while the room is occupied or reserved.',
      );
    }

    if (input.roomNumber !== undefined) {
      this.validateRoomNumber(input.roomNumber);
    }

    this.validateFloor(input.floor);

    if (input.roomTypeId !== undefined) {
      await this.ensureRoomTypeBelongsToHotel(hotelId, input.roomTypeId);
    }

    const roomNumber = input.roomNumber?.trim();

    if (roomNumber !== undefined) {
      const duplicateRoom = await this.prisma.room.findFirst({
        where: {
          hotelId,
          id: { not: roomId },
          roomNumber: {
            equals: roomNumber,
            mode: 'insensitive',
          },
        },
        select: {
          id: true,
        },
      });

      if (duplicateRoom) {
        throw new ConflictException('Another room with this number already exists in this hotel.');
      }
    }

    return this.prisma.room.update({
      where: {
        id: roomId,
      },
      data: {
        ...(roomNumber !== undefined ? { roomNumber } : {}),
        ...(input.roomTypeId !== undefined ? { roomTypeId: input.roomTypeId } : {}),
        ...(input.floor !== undefined ? { floor: input.floor } : {}),
      },
      include: {
        roomType: {
          select: {
            id: true,
            name: true,
            nameAm: true,
            basePriceMinor: true,
            currency: true,
          },
        },
      },
    });
  }

  async updateStatusForHotel(userId: string, hotelId: string, roomId: string, status: RoomStatus) {
    const membership = await this.authorizeHotelStaff(userId, hotelId, [
      HotelRole.HOTEL_OWNER,
      HotelRole.HOTEL_MANAGER,
      HotelRole.RECEPTIONIST,
      HotelRole.HOUSEKEEPING,
    ]);

    if (!Object.values(RoomStatus).includes(status)) {
      throw new BadRequestException('Invalid room status.');
    }

    return this.prisma.$transaction(
      async (tx) => {
        const existingRoom = await tx.room.findFirst({
          where: {
            id: roomId,
            hotelId,
          },
          select: {
            id: true,
            status: true,
          },
        });

        if (!existingRoom) {
          throw new NotFoundException('Room not found for this hotel.');
        }

        if (existingRoom.status === status) {
          return tx.room.findUnique({
            where: { id: roomId },
            include: {
              roomType: {
                select: {
                  id: true,
                  name: true,
                  nameAm: true,
                },
              },
            },
          });
        }

        if (status === RoomStatus.OCCUPIED || status === RoomStatus.RESERVED) {
          throw new ConflictException(
            'Occupied and reserved statuses must be managed through the booking lifecycle.',
          );
        }

        if (existingRoom.status === RoomStatus.OCCUPIED) {
          throw new ConflictException(
            'An occupied room can only be moved to cleaning through guest checkout.',
          );
        }

        if (
          membership.role === HotelRole.HOUSEKEEPING &&
          !(
            existingRoom.status === RoomStatus.CLEANING &&
            status === RoomStatus.AVAILABLE
          )
        ) {
          throw new ForbiddenException(
            'Housekeeping staff can only mark rooms as available after cleaning.',
          );
        }

        const activeAssignment = await tx.roomAssignment.findFirst({
          where: {
            hotelId,
            roomId,
            releasedAt: null,
            booking: {
              status: {
                in: ['PENDING', 'CONFIRMED', 'CHECKED_IN'],
              },
            },
          },
          select: {
            id: true,
          },
        });

        if (activeAssignment) {
          throw new ConflictException(
            'This room has an active booking assignment. Its status cannot be changed manually.',
          );
        }

        const update = await tx.room.updateMany({
          where: {
            id: roomId,
            hotelId,
            status: existingRoom.status,
          },
          data: {
            status,
          },
        });

        if (update.count !== 1) {
          throw new ConflictException(
            'The room status changed during this operation. Refresh and try again.',
          );
        }

        return tx.room.findUnique({
          where: { id: roomId },
          include: {
            roomType: {
              select: {
                id: true,
                name: true,
                nameAm: true,
              },
            },
          },
        });
      },
      {
        isolationLevel: 'Serializable',
      },
    );
  }
}
