import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, HotelRole, RoomStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import { isBookingTransitionAllowed } from './booking-state-machine';

const MAX_TRANSACTION_ATTEMPTS = 3;

const FRONT_DESK_ROLES: HotelRole[] = [
  HotelRole.HOTEL_OWNER,
  HotelRole.HOTEL_MANAGER,
  HotelRole.RECEPTIONIST,
];

@Injectable()
export class StaffBookingActionsService {
  constructor(private readonly prisma: PrismaService) {}

  async transitionBooking(
    userId: string,
    hotelId: string,
    bookingId: string,
    nextStatus: BookingStatus,
  ) {
    if (nextStatus !== BookingStatus.CHECKED_IN && nextStatus !== BookingStatus.COMPLETED) {
      throw new ConflictException('Only check-in and check-out actions are supported.');
    }

    for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt++) {
      try {
        return await this.prisma.$transaction(
          async (tx) => {
            const membership = await tx.hotelMembership.findFirst({
              where: {
                userId,
                hotelId,
                isActive: true,
                role: {
                  in: FRONT_DESK_ROLES,
                },
              },
              select: {
                id: true,
              },
            });

            if (!membership) {
              throw new ForbiddenException(
                'You do not have permission to perform front desk actions for this hotel.',
              );
            }

            const booking = await tx.booking.findFirst({
              where: {
                id: bookingId,
                hotelId,
              },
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

            if (!isBookingTransitionAllowed(booking.status, nextStatus)) {
              throw new ConflictException(
                `Booking ${booking.bookingReference} cannot move from ${booking.status} to ${nextStatus}.`,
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
                    roomNumber: true,
                    status: true,
                  },
                },
              },
            });

            if (assignments.length !== booking.numberOfRooms) {
              throw new ConflictException(
                `This booking requires ${booking.numberOfRooms} active room assignment(s). Currently assigned: ${assignments.length}.`,
              );
            }

            const roomIds = assignments.map((assignment) => assignment.roomId);

            if (nextStatus === BookingStatus.CHECKED_IN) {
              const unavailableRoom = assignments.find(
                (assignment) => assignment.room.status !== RoomStatus.AVAILABLE,
              );

              if (unavailableRoom) {
                throw new ConflictException(
                  `Room ${unavailableRoom.room.roomNumber} is not available for check-in.`,
                );
              }

              const roomUpdate = await tx.room.updateMany({
                where: {
                  id: {
                    in: roomIds,
                  },
                  hotelId,
                  status: RoomStatus.AVAILABLE,
                },
                data: {
                  status: RoomStatus.OCCUPIED,
                },
              });

              if (roomUpdate.count !== roomIds.length) {
                throw new ConflictException(
                  'One or more rooms changed status. Refresh and try again.',
                );
              }
            }

            if (nextStatus === BookingStatus.COMPLETED) {
              const notOccupiedRoom = assignments.find(
                (assignment) => assignment.room.status !== RoomStatus.OCCUPIED,
              );

              if (notOccupiedRoom) {
                throw new ConflictException(
                  `Room ${notOccupiedRoom.room.roomNumber} is not marked as occupied. Resolve its room status before checkout.`,
                );
              }

              const roomUpdate = await tx.room.updateMany({
                where: {
                  id: {
                    in: roomIds,
                  },
                  hotelId,
                  status: RoomStatus.OCCUPIED,
                },
                data: {
                  status: RoomStatus.CLEANING,
                },
              });

              if (roomUpdate.count !== roomIds.length) {
                throw new ConflictException(
                  'One or more rooms changed status. Refresh and try again.',
                );
              }
            }

            const bookingUpdate = await tx.booking.updateMany({
              where: {
                id: bookingId,
                hotelId,
                status: booking.status,
              },
              data: {
                status: nextStatus,
              },
            });

            if (bookingUpdate.count !== 1) {
              throw new ConflictException('The booking status changed. Refresh and try again.');
            }

            if (nextStatus === BookingStatus.COMPLETED) {
              await tx.roomAssignment.updateMany({
                where: {
                  hotelId,
                  bookingId,
                  releasedAt: null,
                },
                data: {
                  releasedAt: new Date(),
                  releaseReason: 'Automatically released during guest checkout.',
                },
              });
            }

            return tx.booking.findUniqueOrThrow({
              where: {
                id: bookingId,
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
                roomType: {
                  select: {
                    id: true,
                    name: true,
                  },
                },
                roomAssignments: {
                  include: {
                    room: {
                      select: {
                        id: true,
                        roomNumber: true,
                        status: true,
                      },
                    },
                  },
                },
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
            'The booking changed during this operation. Refresh and try again.',
          );
        }

        throw error;
      }
    }

    throw new ConflictException('Unable to update the booking. Please try again.');
  }
}
