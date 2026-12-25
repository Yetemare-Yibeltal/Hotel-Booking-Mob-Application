import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoomTypeDto } from '../room-types/dto/create-room-type.dto';
import { UpdateRoomTypeDto } from '../room-types/dto/update-room-type.dto';
import { PlatformAuditLogService } from './platform-audit-log.service';

@Injectable()
export class PlatformHotelRoomTypesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: PlatformAuditLogService,
  ) {}

  async findAll(hotelId: string) {
    await this.ensureHotelExists(hotelId);

    return this.prisma.roomType.findMany({
      where: { hotelId },
      include: {
        _count: {
          select: {
            rooms: true,
            bookings: true,
          },
        },
      },
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });
  }

  async create(hotelId: string, actorUserId: string, dto: CreateRoomTypeDto) {
    await this.ensureHotelExists(hotelId);

    const name = dto.name.trim();

    const duplicate = await this.prisma.roomType.findFirst({
      where: {
        hotelId,
        name: { equals: name, mode: 'insensitive' },
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException('A room type with this name already exists in this hotel.');
    }

    return this.prisma.$transaction(async (tx) => {
      const roomType = await tx.roomType.create({
        data: {
          hotelId,
          name,
          nameAm: dto.nameAm?.trim() || null,
          description: dto.description?.trim() || null,
          descriptionAm: dto.descriptionAm?.trim() || null,
          basePriceMinor: dto.basePriceMinor,
          currency: (dto.currency || 'ETB').toUpperCase(),
          maxAdults: dto.maxAdults,
          maxChildren: dto.maxChildren ?? 0,
          bedConfig: dto.bedConfig?.trim() || null,
          sizeSqm: dto.sizeSqm ?? null,
        },
        include: {
          _count: {
            select: { rooms: true, bookings: true },
          },
        },
      });

      await this.auditLog.record(
        {
          actorUserId,
          hotelId,
          action: 'HOTEL_ROOM_TYPE_CREATED',
          entityType: 'RoomType',
          entityId: roomType.id,
          metadata: {
            name: roomType.name,
            basePriceMinor: roomType.basePriceMinor,
            currency: roomType.currency,
          } as Prisma.InputJsonValue,
        },
        tx,
      );

      return roomType;
    });
  }

  async update(hotelId: string, roomTypeId: string, actorUserId: string, dto: UpdateRoomTypeDto) {
    await this.ensureHotelExists(hotelId);

    const existing = await this.prisma.roomType.findFirst({
      where: { id: roomTypeId, hotelId },
    });

    if (!existing) {
      throw new NotFoundException('Room type not found for this hotel.');
    }

    if (dto.name !== undefined) {
      const normalizedName = dto.name.trim();

      const duplicate = await this.prisma.roomType.findFirst({
        where: {
          hotelId,
          id: { not: roomTypeId },
          name: { equals: normalizedName, mode: 'insensitive' },
        },
        select: { id: true },
      });

      if (duplicate) {
        throw new ConflictException(
          'Another room type with this name already exists in this hotel.',
        );
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.roomType.update({
        where: { id: roomTypeId },
        data: {
          ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
          ...(dto.nameAm !== undefined ? { nameAm: dto.nameAm?.trim() || null } : {}),
          ...(dto.description !== undefined
            ? { description: dto.description?.trim() || null }
            : {}),
          ...(dto.descriptionAm !== undefined
            ? { descriptionAm: dto.descriptionAm?.trim() || null }
            : {}),
          ...(dto.basePriceMinor !== undefined ? { basePriceMinor: dto.basePriceMinor } : {}),
          ...(dto.currency !== undefined ? { currency: dto.currency.toUpperCase() } : {}),
          ...(dto.maxAdults !== undefined ? { maxAdults: dto.maxAdults } : {}),
          ...(dto.maxChildren !== undefined ? { maxChildren: dto.maxChildren } : {}),
          ...(dto.bedConfig !== undefined ? { bedConfig: dto.bedConfig?.trim() || null } : {}),
          ...(dto.sizeSqm !== undefined ? { sizeSqm: dto.sizeSqm } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        },
        include: {
          _count: {
            select: { rooms: true, bookings: true },
          },
        },
      });

      await this.auditLog.record(
        {
          actorUserId,
          hotelId,
          action: 'HOTEL_ROOM_TYPE_UPDATED',
          entityType: 'RoomType',
          entityId: roomTypeId,
          metadata: {
            before: {
              name: existing.name,
              basePriceMinor: existing.basePriceMinor,
              isActive: existing.isActive,
            },
            after: {
              name: updated.name,
              basePriceMinor: updated.basePriceMinor,
              isActive: updated.isActive,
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
}
