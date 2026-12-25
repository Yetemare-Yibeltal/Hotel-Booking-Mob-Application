import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RoomStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoomDto } from '../rooms/dto/create-room.dto';
import { UpdateRoomDto } from '../rooms/dto/update-room.dto';
import { PlatformAuditLogService } from './platform-audit-log.service';

@Injectable()
export class PlatformHotelRoomsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: PlatformAuditLogService,
  ) {}

  async findAll(hotelId: string, roomTypeId?: string, status?: RoomStatus) {
    await this.ensureHotelExists(hotelId);

    if (roomTypeId) {
      const roomType = await this.prisma.roomType.findFirst({
        where: { id: roomTypeId, hotelId },
        select: { id: true },
      });

      if (!roomType) {
        throw new NotFoundException('Room type not found for this hotel.');
      }
    }

    if (status && !Object.values(RoomStatus).includes(status)) {
      throw new BadRequestException('Invalid room status.');
    }

    return this.prisma.room.findMany({
      where: {
        hotelId,
        ...(roomTypeId ? { roomTypeId } : {}),
        ...(status ? { status } : {}),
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

  async findOne(hotelId: string, roomId: string) {
    await this.ensureHotelExists(hotelId);

    const room = await this.prisma.room.findFirst({
      where: { id: roomId, hotelId },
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

  async create(hotelId: string, actorUserId: string, dto: CreateRoomDto) {
    await this.ensureHotelExists(hotelId);
    this.validateRoomNumber(dto.roomNumber);
    this.validateFloor(dto.floor);

    await this.ensureActiveRoomType(hotelId, dto.roomTypeId);

    const roomNumber = dto.roomNumber.trim();

    const duplicate = await this.prisma.room.findFirst({
      where: {
        hotelId,
        roomNumber: { equals: roomNumber, mode: 'insensitive' },
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException('A room with this number already exists in this hotel.');
    }

    return this.prisma.$transaction(async (tx) => {
      const room = await tx.room.create({
        data: {
          hotelId,
          roomTypeId: dto.roomTypeId,
          roomNumber,
          floor: dto.floor ?? null,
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

      await this.auditLog.record(
        {
          actorUserId,
          hotelId,
          action: 'HOTEL_ROOM_CREATED',
          entityType: 'Room',
          entityId: room.id,
          metadata: {
            roomNumber: room.roomNumber,
            roomTypeId: room.roomTypeId,
            floor: room.floor,
          } as Prisma.InputJsonValue,
        },
        tx,
      );

      return room;
    });
  }

  async update(hotelId: string, roomId: string, actorUserId: string, dto: UpdateRoomDto) {
    await this.ensureHotelExists(hotelId);

    const existing = await this.prisma.room.findFirst({
      where: { id: roomId, hotelId },
    });

    if (!existing) {
      throw new NotFoundException('Room not found for this hotel.');
    }

    if (existing.status === RoomStatus.OCCUPIED || existing.status === RoomStatus.RESERVED) {
      throw new BadRequestException(
        'Room details cannot be changed while the room is occupied or reserved.',
      );
    }

    if (dto.roomNumber !== undefined) {
      this.validateRoomNumber(dto.roomNumber);
    }

    this.validateFloor(dto.floor);

    if (dto.roomTypeId !== undefined) {
      await this.ensureActiveRoomType(hotelId, dto.roomTypeId);
    }

    const roomNumber = dto.roomNumber?.trim();

    if (roomNumber !== undefined) {
      const duplicate = await this.prisma.room.findFirst({
        where: {
          hotelId,
          id: { not: roomId },
          roomNumber: { equals: roomNumber, mode: 'insensitive' },
        },
        select: { id: true },
      });

      if (duplicate) {
        throw new ConflictException('Another room with this number already exists in this hotel.');
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.room.update({
        where: { id: roomId },
        data: {
          ...(roomNumber !== undefined ? { roomNumber } : {}),
          ...(dto.roomTypeId !== undefined ? { roomTypeId: dto.roomTypeId } : {}),
          ...(dto.floor !== undefined ? { floor: dto.floor } : {}),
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

      await this.auditLog.record(
        {
          actorUserId,
          hotelId,
          action: 'HOTEL_ROOM_UPDATED',
          entityType: 'Room',
          entityId: roomId,
          metadata: {
            before: {
              roomNumber: existing.roomNumber,
              roomTypeId: existing.roomTypeId,
              floor: existing.floor,
            },
            after: {
              roomNumber: updated.roomNumber,
              roomTypeId: updated.roomTypeId,
              floor: updated.floor,
            },
          } as Prisma.InputJsonValue,
        },
        tx,
      );

      return updated;
    });
  }

  private async ensureHotelExists(hotelId: string) {
    const hotel = await this.prisma.hotel.findUnique({
      where: { id: hotelId },
      select: { id: true },
    });

    if (!hotel) {
      throw new NotFoundException('Hotel not found.');
    }

    return hotel;
  }

  private async ensureActiveRoomType(hotelId: string, roomTypeId: string) {
    const roomType = await this.prisma.roomType.findFirst({
      where: {
        id: roomTypeId,
        hotelId,
        isActive: true,
      },
      select: { id: true },
    });

    if (!roomType) {
      throw new NotFoundException('An active room type with this ID was not found for this hotel.');
    }

    return roomType;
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
}
