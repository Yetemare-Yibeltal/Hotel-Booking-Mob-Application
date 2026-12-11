import { Injectable } from '@nestjs/common';
import { BookingStatus, RoomStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

const BLOCKING_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
  BookingStatus.CHECKED_IN,
];

export interface RoomInventory {
  roomTypeId: string;
  totalRooms: number;
  bookedRooms: number;
  availableRooms: number;
}

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async getRoomTypeInventory(
    hotelId: string,
    roomTypeIds: string[],
    checkInDate: Date,
    checkOutDate: Date,
  ): Promise<RoomInventory[]> {
    if (roomTypeIds.length === 0) {
      return [];
    }

    const uniqueRoomTypeIds = [...new Set(roomTypeIds)];

    const [physicalRoomCounts, overlappingBookings] = await Promise.all([
      this.prisma.room.groupBy({
        by: ['roomTypeId'],
        where: {
          hotelId,
          roomTypeId: {
            in: uniqueRoomTypeIds,
          },
          status: {
            notIn: [RoomStatus.MAINTENANCE, RoomStatus.OUT_OF_SERVICE],
          },
        },
        _count: {
          _all: true,
        },
      }),

      this.prisma.booking.groupBy({
        by: ['roomTypeId'],
        where: {
          hotelId,
          roomTypeId: {
            in: uniqueRoomTypeIds,
          },
          status: {
            in: BLOCKING_BOOKING_STATUSES,
          },
          checkInDate: {
            lt: checkOutDate,
          },
          checkOutDate: {
            gt: checkInDate,
          },
        },
        _sum: {
          numberOfRooms: true,
        },
      }),
    ]);

    const totalRoomsByType = new Map(
      physicalRoomCounts.map((item) => [item.roomTypeId, item._count._all]),
    );

    const bookedRoomsByType = new Map(
      overlappingBookings.map((item) => [item.roomTypeId, item._sum.numberOfRooms ?? 0]),
    );

    return uniqueRoomTypeIds.map((roomTypeId) => {
      const totalRooms = totalRoomsByType.get(roomTypeId) ?? 0;
      const bookedRooms = bookedRoomsByType.get(roomTypeId) ?? 0;

      return {
        roomTypeId,
        totalRooms,
        bookedRooms,
        availableRooms: Math.max(0, totalRooms - bookedRooms),
      };
    });
  }
}
