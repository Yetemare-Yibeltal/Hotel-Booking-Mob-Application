import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, HotelRole, RoomStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

const MAX_TRANSACTION_ATTEMPTS = 3;

const ROOM_ASSIGNMENT_ROLES: HotelRole[] = [
  HotelRole.HOTEL_OWNER,
  HotelRole.HOTEL_MANAGER,
  HotelRole.RECEPTIONIST,
];

const BLOCKING_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
  BookingStatus.CHECKED_IN,
];

const ASSIGNABLE_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.CONFIRMED,
  BookingStatus.CHECKED_IN,
];

const RELEASABLE_BOOKING_STATUSES: BookingStatus[] = [
  BookingStatus.CANCELLED,
  BookingStatus.COMPLETED,
  BookingStatus.REJECTED,
  BookingStatus.NO_SHOW,
];

@Injectable()
export class RoomAssignmentsService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Confirms that the authenticated user can manage room assignments
   * for the requested hotel.
   */
  private async authorizeHotelStaff(
    tx: Parameters<Parameters<PrismaService['$transaction']>[0]>[0],
    userId: string,
    hotelId: string,
  ) {
    const membership = await tx.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        role: {
          in: ROOM_ASSIGNMENT_ROLES,
        },
      },
      select: {
        id: true,
        role: true,
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You do not have permission to manage room assignments for this hotel.',
      );
    }

    return membership;
  }

  /**
   * Assigns physical rooms to a confirmed booking.
   *
   * Each physical room receives its own RoomAssignment record.
   * Historical assignments are preserved when released.
   */
  async assignRoomsForBooking(
    userId: string,
    hotelId: string,
    bookingId: string,
    roomIds: string[],
  ) {
    if (!Array.isArray(roomIds) || roomIds.length === 0) {
      throw new BadRequestException('Select at least one physical room.');
    }

    if (roomIds.length > 20) {
      throw new BadRequestException('A maximum of 20 rooms can be assigned at once.');
    }

    if (new Set(roomIds).size !== roomIds.length) {
      throw new BadRequestException('The selected room IDs must be unique.');
    }

    for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            await this.authorizeHotelStaff(tx, userId, hotelId);

            const hotel = await tx.hotel.findFirst({
              where: {
                id: hotelId,
                deletedAt: null,
              },
              select: {
                id: true,
                name: true,
              },
            });

            if (!hotel) {
              throw new NotFoundException('Hotel not found.');
            }

            const booking = await tx.booking.findFirst({
              where: {
                id: bookingId,
                hotelId,
              },
              select: {
                id: true,
                bookingReference: true,
                hotelId: true,
                roomTypeId: true,
                numberOfRooms: true,
                checkInDate: true,
                checkOutDate: true,
                status: true,
              },
            });

            if (!booking) {
              throw new NotFoundException('Booking not found for this hotel.');
            }

            if (!ASSIGNABLE_BOOKING_STATUSES.includes(booking.status)) {
              throw new ConflictException(
                `Rooms can only be assigned to confirmed or checked-in bookings. Current status: ${booking.status}.`,
              );
            }

            if (roomIds.length !== booking.numberOfRooms) {
              throw new BadRequestException(
                `This booking requires exactly ${booking.numberOfRooms} physical room(s).`,
              );
            }

            const existingAssignments = await tx.roomAssignment.findMany({
              where: {
                hotelId,
                bookingId,
                releasedAt: null,
              },
              select: {
                id: true,
              },
            });

            if (existingAssignments.length > 0) {
              throw new ConflictException(
                'This booking already has active room assignments. Release the existing assignments before assigning rooms again.',
              );
            }

            const rooms = await tx.room.findMany({
              where: {
                id: {
                  in: roomIds,
                },
                hotelId,
              },
              select: {
                id: true,
                roomNumber: true,
                roomTypeId: true,
                status: true,
                floor: true,
              },
            });

            if (rooms.length !== roomIds.length) {
              throw new NotFoundException(
                'One or more selected rooms were not found in this hotel.',
              );
            }

            const wrongRoomType = rooms.find((room) => room.roomTypeId !== booking.roomTypeId);

            if (wrongRoomType) {
              throw new BadRequestException(
                `Room ${wrongRoomType.roomNumber} does not belong to the room type reserved by this booking.`,
              );
            }

            const unavailableRoom = rooms.find((room) => room.status !== RoomStatus.AVAILABLE);

            if (unavailableRoom) {
              throw new ConflictException(
                `Room ${unavailableRoom.roomNumber} is not currently marked as available.`,
              );
            }

            /**
             * Check date overlaps against other active assignments.
             *
             * Checkout on the same date as another check-in is allowed.
             */
            const conflictingAssignment = await tx.roomAssignment.findFirst({
              where: {
                hotelId,
                roomId: {
                  in: roomIds,
                },
                releasedAt: null,
                booking: {
                  status: {
                    in: BLOCKING_BOOKING_STATUSES,
                  },
                  checkInDate: {
                    lt: booking.checkOutDate,
                  },
                  checkOutDate: {
                    gt: booking.checkInDate,
                  },
                },
              },
              select: {
                room: {
                  select: {
                    roomNumber: true,
                  },
                },
                booking: {
                  select: {
                    bookingReference: true,
                    checkInDate: true,
                    checkOutDate: true,
                  },
                },
              },
            });

            if (conflictingAssignment) {
              throw new ConflictException(
                `Room ${conflictingAssignment.room.roomNumber} is already assigned to booking ${conflictingAssignment.booking.bookingReference} for overlapping dates.`,
              );
            }

            await tx.roomAssignment.createMany({
              data: rooms.map((room) => ({
                hotelId,
                bookingId,
                roomId: room.id,
                assignedByUserId: userId,
              })),
            });

            return tx.roomAssignment.findMany({
              where: {
                hotelId,
                bookingId,
                releasedAt: null,
              },
              include: {
                room: {
                  select: {
                    id: true,
                    roomNumber: true,
                    floor: true,
                    status: true,
                    roomType: {
                      select: {
                        id: true,
                        name: true,
                        nameAm: true,
                      },
                    },
                  },
                },
                assignedBy: {
                  select: {
                    id: true,
                    fullName: true,
                    email: true,
                  },
                },
                booking: {
                  select: {
                    id: true,
                    bookingReference: true,
                    checkInDate: true,
                    checkOutDate: true,
                    status: true,
                  },
                },
              },
              orderBy: {
                createdAt: 'asc',
              },
            });
          },
          {
            isolationLevel: 'Serializable',
          },
        );
      } catch (error) {
        const isSerializationConflict =
          typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2034';

        if (isSerializationConflict && attempt < MAX_TRANSACTION_ATTEMPTS) {
          continue;
        }

        if (isSerializationConflict) {
          throw new ConflictException(
            'Room availability changed during assignment. Please refresh and try again.',
          );
        }

        throw error;
      }
    }

    throw new ConflictException('Unable to assign rooms. Please try again.');
  }

  /**
   * Releases all active physical room assignments for a terminal booking.
   *
   * Assignment records are retained for historical and audit purposes.
   */
  async releaseRoomsForBooking(
    userId: string,
    hotelId: string,
    bookingId: string,
    releaseReason?: string,
  ) {
    const normalizedReason = releaseReason?.trim() || null;

    if (normalizedReason && normalizedReason.length > 500) {
      throw new BadRequestException('The release reason cannot exceed 500 characters.');
    }

    return this.prisma.$transaction(
      async (tx) => {
        await this.authorizeHotelStaff(tx, userId, hotelId);

        const booking = await tx.booking.findFirst({
          where: {
            id: bookingId,
            hotelId,
          },
          select: {
            id: true,
            bookingReference: true,
            status: true,
          },
        });

        if (!booking) {
          throw new NotFoundException('Booking not found for this hotel.');
        }

        if (!RELEASABLE_BOOKING_STATUSES.includes(booking.status)) {
          throw new ConflictException(
            `Room assignments cannot be released while booking ${booking.bookingReference} has status ${booking.status}.`,
          );
        }

        const releasedAt = new Date();

        const result = await tx.roomAssignment.updateMany({
          where: {
            hotelId,
            bookingId,
            releasedAt: null,
          },
          data: {
            releasedAt,
            releaseReason: normalizedReason,
          },
        });

        const assignments = await tx.roomAssignment.findMany({
          where: {
            hotelId,
            bookingId,
          },
          include: {
            room: {
              select: {
                id: true,
                roomNumber: true,
                floor: true,
                status: true,
              },
            },
            assignedBy: {
              select: {
                id: true,
                fullName: true,
                email: true,
              },
            },
          },
          orderBy: {
            createdAt: 'asc',
          },
        });

        return {
          bookingReference: booking.bookingReference,
          releasedCount: result.count,
          assignments,
        };
      },
      {
        isolationLevel: 'Serializable',
      },
    );
  }

  /**
   * Lists current and historical room assignments for a booking.
   */
  async findAssignmentsForBooking(userId: string, hotelId: string, bookingId: string) {
    await this.authorizeHotelStaff(this.prisma, userId, hotelId);

    const booking = await this.prisma.booking.findFirst({
      where: {
        id: bookingId,
        hotelId,
      },
      select: {
        id: true,
        bookingReference: true,
        checkInDate: true,
        checkOutDate: true,
        numberOfRooms: true,
        status: true,
      },
    });

    if (!booking) {
      throw new NotFoundException('Booking not found for this hotel.');
    }

    const assignments = await this.prisma.roomAssignment.findMany({
      where: {
        hotelId,
        bookingId,
      },
      include: {
        room: {
          select: {
            id: true,
            roomNumber: true,
            floor: true,
            status: true,
            roomType: {
              select: {
                id: true,
                name: true,
                nameAm: true,
              },
            },
          },
        },
        assignedBy: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'asc',
      },
    });

    return {
      booking,
      assignments,
      activeAssignmentCount: assignments.filter((assignment) => assignment.releasedAt === null)
        .length,
    };
  }
}
