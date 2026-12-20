import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, HotelRole, Prisma, RoomStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

const FRONT_DESK_ROLES: HotelRole[] = [
  HotelRole.HOTEL_OWNER,
  HotelRole.HOTEL_MANAGER,
  HotelRole.RECEPTIONIST,
];

const MAX_TRANSACTION_ATTEMPTS = 3;

@Injectable()
export class BookingLifecycleService {
  constructor(private readonly prisma: PrismaService) {}

  private async authorizeStaff(tx: Prisma.TransactionClient, userId: string, hotelId: string) {
    const membership = await tx.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        role: { in: FRONT_DESK_ROLES },
      },
      select: { id: true },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You do not have permission to manage front-desk bookings for this hotel.',
      );
    }
  }

  async checkIn(userId: string, hotelId: string, bookingId: string) {
    return this.runSerializable(async (tx) => {
      await this.authorizeStaff(tx, userId, hotelId);

      const booking = await tx.booking.findFirst({
        where: { id: bookingId, hotelId },
        select: {
          id: true,
          bookingReference: true,
          status: true,
          numberOfRooms: true,
        },
      });

      if (!booking) {
        throw new NotFoundException('Booking not found for this hotel.');
      }

      if (booking.status !== BookingStatus.CONFIRMED) {
        throw new ConflictException(
          `Only confirmed bookings can be checked in. Current status: ${booking.status}.`,
        );
      }

      const assignments = await tx.roomAssignment.findMany({
        where: {
          hotelId,
          bookingId,
          releasedAt: null,
        },
        select: {
          roomId: true,
          room: {
            select: {
              id: true,
              roomNumber: true,
              status: true,
            },
          },
        },
      });

      if (assignments.length !== booking.numberOfRooms) {
        throw new ConflictException(
          `Assign all ${booking.numberOfRooms} required room(s) before checking in.`,
        );
      }

      const unavailableRoom = assignments.find(
        (assignment) => assignment.room.status !== RoomStatus.AVAILABLE,
      );

      if (unavailableRoom) {
        throw new ConflictException(
          `Room ${unavailableRoom.room.roomNumber} is not available for check-in.`,
        );
      }

      const roomIds = assignments.map((assignment) => assignment.roomId);

      const roomUpdate = await tx.room.updateMany({
        where: {
          id: { in: roomIds },
          hotelId,
          status: RoomStatus.AVAILABLE,
        },
        data: { status: RoomStatus.OCCUPIED },
      });

      if (roomUpdate.count !== roomIds.length) {
        throw new ConflictException(
          'One or more rooms changed status. Refresh the booking and try again.',
        );
      }

      const bookingUpdate = await tx.booking.updateMany({
        where: {
          id: bookingId,
          hotelId,
          status: BookingStatus.CONFIRMED,
        },
        data: { status: BookingStatus.CHECKED_IN },
      });

      if (bookingUpdate.count !== 1) {
        throw new ConflictException('The booking status changed. Refresh and try again.');
      }

      return {
        bookingId,
        bookingReference: booking.bookingReference,
        status: BookingStatus.CHECKED_IN,
        checkedInAt: new Date(),
        rooms: assignments.map((assignment) => ({
          id: assignment.room.id,
          roomNumber: assignment.room.roomNumber,
          status: RoomStatus.OCCUPIED,
        })),
      };
    });
  }

  async checkOut(userId: string, hotelId: string, bookingId: string) {
    return this.runSerializable(async (tx) => {
      await this.authorizeStaff(tx, userId, hotelId);

      const booking = await tx.booking.findFirst({
        where: { id: bookingId, hotelId },
        select: {
          id: true,
          bookingReference: true,
          status: true,
          numberOfRooms: true,
        },
      });

      if (!booking) {
        throw new NotFoundException('Booking not found for this hotel.');
      }

      if (booking.status !== BookingStatus.CHECKED_IN) {
        throw new ConflictException(
          `Only checked-in bookings can be checked out. Current status: ${booking.status}.`,
        );
      }

      const assignments = await tx.roomAssignment.findMany({
        where: {
          hotelId,
          bookingId,
          releasedAt: null,
        },
        select: {
          id: true,
          roomId: true,
          room: {
            select: {
              id: true,
              roomNumber: true,
              status: true,
            },
          },
        },
      });

      if (assignments.length !== booking.numberOfRooms) {
        throw new ConflictException(
          `Checkout requires all ${booking.numberOfRooms} assigned room(s). Found ${assignments.length}.`,
        );
      }

      const unavailableRoom = assignments.find(
        (assignment) => assignment.room.status !== RoomStatus.OCCUPIED,
      );

      if (unavailableRoom) {
        throw new ConflictException(
          `Room ${unavailableRoom.room.roomNumber} is not occupied. Refresh the booking before checkout.`,
        );
      }

      const checkedOutAt = new Date();

      const bookingUpdate = await tx.booking.updateMany({
        where: {
          id: bookingId,
          hotelId,
          status: BookingStatus.CHECKED_IN,
        },
        data: { status: BookingStatus.COMPLETED },
      });

      if (bookingUpdate.count !== 1) {
        throw new ConflictException('The booking status changed. Refresh and try again.');
      }

      const assignmentUpdate = await tx.roomAssignment.updateMany({
        where: {
          hotelId,
          bookingId,
          releasedAt: null,
        },
        data: {
          releasedAt: checkedOutAt,
          releaseReason: 'Automatically released after guest checkout.',
        },
      });

      if (assignmentUpdate.count !== assignments.length) {
        throw new ConflictException(
          'Room assignments changed during checkout. Refresh and try again.',
        );
      }

      const roomIds = assignments.map((assignment) => assignment.roomId);

      const roomUpdate = await tx.room.updateMany({
        where: {
          id: { in: roomIds },
          hotelId,
          status: RoomStatus.OCCUPIED,
        },
        data: { status: RoomStatus.CLEANING },
      });

      if (roomUpdate.count !== roomIds.length) {
        throw new ConflictException(
          'One or more rooms changed status during checkout. Refresh and try again.',
        );
      }

      return {
        bookingId,
        bookingReference: booking.bookingReference,
        status: BookingStatus.COMPLETED,
        checkedOutAt,
        releasedRoomCount: assignments.length,
        rooms: assignments.map((assignment) => ({
          id: assignment.room.id,
          roomNumber: assignment.room.roomNumber,
          status:
            assignment.room.status === RoomStatus.OCCUPIED
              ? RoomStatus.CLEANING
              : assignment.room.status,
        })),
      };
    });
  }

  private async runSerializable<T>(
    operation: (tx: Prisma.TransactionClient) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt++) {
      try {
        return await this.prisma.$transaction(operation, {
          isolationLevel: 'Serializable',
        });
      } catch (error) {
        const isSerializationConflict =
          typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2034';

        if (isSerializationConflict && attempt < MAX_TRANSACTION_ATTEMPTS) {
          continue;
        }

        if (isSerializationConflict) {
          throw new ConflictException(
            'Booking or room availability changed. Refresh and try again.',
          );
        }

        throw error;
      }
    }

    throw new ConflictException('Unable to complete the booking operation. Please try again.');
  }
}
