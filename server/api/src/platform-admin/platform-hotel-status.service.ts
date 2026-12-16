import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { HotelStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

const manageableStatuses: HotelStatus[] = [
  HotelStatus.APPROVED,
  HotelStatus.ACTIVE,
  HotelStatus.INACTIVE,
  HotelStatus.SUSPENDED,
];

const allowedTransitions: Partial<Record<HotelStatus, HotelStatus[]>> = {
  [HotelStatus.APPROVED]: [HotelStatus.ACTIVE],
  [HotelStatus.ACTIVE]: [HotelStatus.INACTIVE, HotelStatus.SUSPENDED],
  [HotelStatus.INACTIVE]: [HotelStatus.ACTIVE, HotelStatus.SUSPENDED],
  [HotelStatus.SUSPENDED]: [HotelStatus.ACTIVE, HotelStatus.INACTIVE],
};

@Injectable()
export class PlatformHotelStatusService {
  constructor(private readonly prisma: PrismaService) {}

  async changeStatus(hotelId: string, requestedStatus: string) {
    if (
      !Object.values(HotelStatus).includes(requestedStatus as HotelStatus) ||
      !manageableStatuses.includes(requestedStatus as HotelStatus)
    ) {
      throw new BadRequestException('Invalid hotel status. Select ACTIVE, INACTIVE, or SUSPENDED.');
    }

    const nextStatus = requestedStatus as HotelStatus;

    const hotel = await this.prisma.hotel.findFirst({
      where: {
        id: hotelId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
      },
    });

    if (!hotel) {
      throw new NotFoundException('Hotel not found.');
    }

    if (!manageableStatuses.includes(hotel.status)) {
      throw new ConflictException(
        `A hotel with status ${hotel.status} cannot be changed through operational status management.`,
      );
    }

    if (hotel.status === nextStatus) {
      throw new ConflictException(`The hotel is already ${nextStatus}.`);
    }

    const permitted = allowedTransitions[hotel.status] ?? [];

    if (!permitted.includes(nextStatus)) {
      throw new ConflictException(
        `Cannot change hotel status from ${hotel.status} to ${nextStatus}.`,
      );
    }

    const result = await this.prisma.hotel.updateMany({
      where: {
        id: hotelId,
        deletedAt: null,
        status: hotel.status,
      },
      data: {
        status: nextStatus,
      },
    });

    if (result.count !== 1) {
      throw new ConflictException(
        'The hotel status changed while this request was being processed. Refresh and try again.',
      );
    }

    return this.prisma.hotel.findFirstOrThrow({
      where: {
        id: hotelId,
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        status: true,
        updatedAt: true,
      },
    });
  }
}
