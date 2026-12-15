import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  HousekeepingTaskPriority,
  HousekeepingTaskStatus,
  HotelRole,
  RoomStatus,
} from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

interface CreateHousekeepingTaskInput {
  roomId: string;
  title: string;
  description?: string;
  assignedToUserId?: string;
  priority?: HousekeepingTaskPriority;
  dueAt?: string;
}

interface ListHousekeepingTasksFilters {
  status?: HousekeepingTaskStatus;
  roomId?: string;
  assignedToUserId?: string;
}

@Injectable()
export class HousekeepingService {
  constructor(private readonly prisma: PrismaService) {}

  private async authorizeMember(userId: string, hotelId: string) {
    const membership = await this.prisma.hotelMembership.findUnique({
      where: {
        userId_hotelId: { userId, hotelId },
      },
      select: {
        role: true,
        isActive: true,
        hotel: {
          select: { deletedAt: true },
        },
      },
    });

    if (!membership || !membership.isActive || membership.hotel.deletedAt) {
      throw new ForbiddenException('You are not an active member of this hotel.');
    }

    return membership;
  }

  private async authorizeManager(userId: string, hotelId: string) {
    const membership = await this.authorizeMember(userId, hotelId);

    if (membership.role !== HotelRole.HOTEL_OWNER && membership.role !== HotelRole.HOTEL_MANAGER) {
      throw new ForbiddenException('Only hotel owners and managers can manage housekeeping tasks.');
    }

    return membership;
  }

  private async authorizeTaskActor(
    userId: string,
    hotelId: string,
    assignedToUserId: string | null,
  ) {
    const membership = await this.authorizeMember(userId, hotelId);

    if (membership.role === HotelRole.HOTEL_OWNER || membership.role === HotelRole.HOTEL_MANAGER) {
      return membership;
    }

    if (membership.role === HotelRole.HOUSEKEEPING && assignedToUserId === userId) {
      return membership;
    }

    throw new ForbiddenException('You are not authorized to perform this housekeeping task.');
  }

  private async validateAssignee(hotelId: string, assignedToUserId?: string) {
    if (!assignedToUserId) return;

    const membership = await this.prisma.hotelMembership.findUnique({
      where: {
        userId_hotelId: {
          userId: assignedToUserId,
          hotelId,
        },
      },
      select: {
        role: true,
        isActive: true,
        user: {
          select: {
            isActive: true,
            deletedAt: true,
          },
        },
      },
    });

    if (
      !membership ||
      !membership.isActive ||
      membership.role !== HotelRole.HOUSEKEEPING ||
      !membership.user.isActive ||
      membership.user.deletedAt
    ) {
      throw new BadRequestException(
        'The assigned user must be an active housekeeping employee of this hotel.',
      );
    }
  }

  private taskInclude() {
    return {
      room: {
        select: {
          id: true,
          roomNumber: true,
          floor: true,
          status: true,
        },
      },
      assignedTo: {
        select: {
          id: true,
          fullName: true,
          phone: true,
          email: true,
        },
      },
      createdBy: {
        select: {
          id: true,
          fullName: true,
        },
      },
    };
  }

  async findAll(userId: string, hotelId: string, filters: ListHousekeepingTasksFilters = {}) {
    const membership = await this.authorizeMember(userId, hotelId);

    if (
      membership.role !== HotelRole.HOTEL_OWNER &&
      membership.role !== HotelRole.HOTEL_MANAGER &&
      membership.role !== HotelRole.HOUSEKEEPING
    ) {
      throw new ForbiddenException('You cannot access housekeeping tasks.');
    }

    const where = {
      hotelId,
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.roomId ? { roomId: filters.roomId } : {}),
      ...(membership.role === HotelRole.HOUSEKEEPING
        ? { assignedToUserId: userId }
        : filters.assignedToUserId
          ? { assignedToUserId: filters.assignedToUserId }
          : {}),
    };

    return this.prisma.housekeepingTask.findMany({
      where,
      include: this.taskInclude(),
      orderBy: [{ priority: 'desc' }, { dueAt: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async findOne(userId: string, hotelId: string, taskId: string) {
    const task = await this.prisma.housekeepingTask.findFirst({
      where: { id: taskId, hotelId },
      include: this.taskInclude(),
    });

    if (!task) {
      throw new NotFoundException('Housekeeping task not found.');
    }

    await this.authorizeTaskActor(userId, hotelId, task.assignedToUserId);

    return task;
  }

  async create(userId: string, hotelId: string, input: CreateHousekeepingTaskInput) {
    await this.authorizeManager(userId, hotelId);

    const title = input.title?.trim();

    if (!title || title.length > 150) {
      throw new BadRequestException('Task title is required and must not exceed 150 characters.');
    }

    const room = await this.prisma.room.findFirst({
      where: {
        id: input.roomId,
        hotelId,
      },
      select: { id: true },
    });

    if (!room) {
      throw new NotFoundException('Room not found in this hotel.');
    }

    await this.validateAssignee(hotelId, input.assignedToUserId);

    let dueAt: Date | undefined;

    if (input.dueAt) {
      dueAt = new Date(input.dueAt);

      if (Number.isNaN(dueAt.getTime())) {
        throw new BadRequestException('Invalid task due date.');
      }
    }

    return this.prisma.housekeepingTask.create({
      data: {
        hotelId,
        roomId: input.roomId,
        createdByUserId: userId,
        assignedToUserId: input.assignedToUserId,
        title,
        description: input.description?.trim() || null,
        priority: input.priority ?? HousekeepingTaskPriority.NORMAL,
        dueAt,
      },
      include: this.taskInclude(),
    });
  }

  async reassign(userId: string, hotelId: string, taskId: string, assignedToUserId: string | null) {
    await this.authorizeManager(userId, hotelId);

    const task = await this.prisma.housekeepingTask.findFirst({
      where: { id: taskId, hotelId },
    });

    if (!task) {
      throw new NotFoundException('Housekeeping task not found.');
    }

    if (
      task.status === HousekeepingTaskStatus.COMPLETED ||
      task.status === HousekeepingTaskStatus.CANCELLED
    ) {
      throw new BadRequestException('Completed or cancelled tasks cannot be reassigned.');
    }

    await this.validateAssignee(hotelId, assignedToUserId ?? undefined);

    return this.prisma.housekeepingTask.update({
      where: { id: taskId },
      data: { assignedToUserId },
      include: this.taskInclude(),
    });
  }

  async start(userId: string, hotelId: string, taskId: string) {
    const task = await this.prisma.housekeepingTask.findFirst({
      where: { id: taskId, hotelId },
    });

    if (!task) {
      throw new NotFoundException('Housekeeping task not found.');
    }

    await this.authorizeTaskActor(userId, hotelId, task.assignedToUserId);

    if (task.status !== HousekeepingTaskStatus.PENDING) {
      throw new BadRequestException('Only pending tasks can be started.');
    }

    return this.prisma.$transaction(async (tx) => {
      const room = await tx.room.findFirst({
        where: {
          id: task.roomId,
          hotelId,
        },
        select: { status: true },
      });

      if (!room) {
        throw new NotFoundException('Room not found.');
      }

      if (
        room.status === RoomStatus.OCCUPIED ||
        room.status === RoomStatus.RESERVED ||
        room.status === RoomStatus.MAINTENANCE ||
        room.status === RoomStatus.OUT_OF_SERVICE
      ) {
        throw new BadRequestException(
          'This room cannot be cleaned while it is occupied, reserved, or unavailable.',
        );
      }

      const updated = await tx.housekeepingTask.update({
        where: { id: taskId },
        data: {
          status: HousekeepingTaskStatus.IN_PROGRESS,
          startedAt: new Date(),
        },
        include: this.taskInclude(),
      });

      await tx.room.update({
        where: { id: task.roomId },
        data: { status: RoomStatus.CLEANING },
      });

      return updated;
    });
  }

  async complete(userId: string, hotelId: string, taskId: string) {
    const task = await this.prisma.housekeepingTask.findFirst({
      where: { id: taskId, hotelId },
    });

    if (!task) {
      throw new NotFoundException('Housekeeping task not found.');
    }

    await this.authorizeTaskActor(userId, hotelId, task.assignedToUserId);

    if (task.status !== HousekeepingTaskStatus.IN_PROGRESS) {
      throw new BadRequestException('Only in-progress tasks can be completed.');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.housekeepingTask.update({
        where: { id: taskId },
        data: {
          status: HousekeepingTaskStatus.COMPLETED,
          completedAt: new Date(),
        },
        include: this.taskInclude(),
      });

      const remainingTasks = await tx.housekeepingTask.count({
        where: {
          hotelId,
          roomId: task.roomId,
          id: { not: taskId },
          status: {
            in: [HousekeepingTaskStatus.PENDING, HousekeepingTaskStatus.IN_PROGRESS],
          },
        },
      });

      if (remainingTasks === 0) {
        await tx.room.updateMany({
          where: {
            id: task.roomId,
            hotelId,
            status: RoomStatus.CLEANING,
          },
          data: { status: RoomStatus.AVAILABLE },
        });
      }

      return updated;
    });
  }

  async cancel(userId: string, hotelId: string, taskId: string) {
    await this.authorizeManager(userId, hotelId);

    const task = await this.prisma.housekeepingTask.findFirst({
      where: { id: taskId, hotelId },
    });

    if (!task) {
      throw new NotFoundException('Housekeeping task not found.');
    }

    if (task.status !== HousekeepingTaskStatus.PENDING) {
      throw new BadRequestException('Only pending tasks can be cancelled.');
    }

    return this.prisma.housekeepingTask.update({
      where: { id: taskId },
      data: { status: HousekeepingTaskStatus.CANCELLED },
      include: this.taskInclude(),
    });
  }
}
