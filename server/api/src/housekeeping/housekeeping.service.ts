import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  HousekeepingTaskEventType,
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

  private async validateAssignee(hotelId: string, assignedToUserId?: string | null) {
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
      events: {
        include: {
          actor: {
            select: {
              id: true,
              fullName: true,
            },
          },
        },
        orderBy: {
          createdAt: 'desc' as const,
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

    if (!title || title.length < 2 || title.length > 150) {
      throw new BadRequestException('Task title must be between 2 and 150 characters.');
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

    return this.prisma.$transaction(async (tx) => {
      const existingTask = await tx.housekeepingTask.findFirst({
        where: {
          hotelId,
          roomId: input.roomId,
          title,
          status: {
            in: [
              HousekeepingTaskStatus.PENDING,
              HousekeepingTaskStatus.IN_PROGRESS,
            ],
          },
        },
        select: { id: true },
      });

      if (existingTask) {
        throw new ConflictException(
          'An active housekeeping task with this title already exists for this room.',
        );
      }

      const task = await tx.housekeepingTask.create({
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
      });

      await tx.housekeepingTaskEvent.create({
        data: {
          hotelId,
          taskId: task.id,
          actorUserId: userId,
          eventType: HousekeepingTaskEventType.CREATED,
          description: `Created housekeeping task: ${title}`,
        },
      });

      if (input.assignedToUserId) {
        await tx.housekeepingTaskEvent.create({
          data: {
            hotelId,
            taskId: task.id,
            actorUserId: userId,
            eventType: HousekeepingTaskEventType.ASSIGNED,
            description: 'Task assigned to a housekeeping employee.',
          },
        });
      }

      return tx.housekeepingTask.findUniqueOrThrow({
        where: { id: task.id },
        include: this.taskInclude(),
      });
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

    await this.validateAssignee(hotelId, assignedToUserId);

    return this.prisma.$transaction(async (tx) => {
      const taskUpdate = await tx.housekeepingTask.updateMany({
        where: {
          id: taskId,
          hotelId,
          assignedToUserId: task.assignedToUserId,
          status: task.status,
        },
        data: { assignedToUserId },
      });

      if (taskUpdate.count !== 1) {
        throw new ConflictException(
          'The housekeeping task changed during reassignment. Refresh and try again.',
        );
      }

      await tx.housekeepingTaskEvent.create({
        data: {
          hotelId,
          taskId,
          actorUserId: userId,
          eventType: assignedToUserId
            ? HousekeepingTaskEventType.ASSIGNED
            : HousekeepingTaskEventType.UNASSIGNED,
          description: assignedToUserId
            ? 'Task assigned to a housekeeping employee.'
            : 'Task assignment removed.',
        },
      });

      return tx.housekeepingTask.findUniqueOrThrow({
        where: { id: taskId },
        include: this.taskInclude(),
      });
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

      const taskUpdate = await tx.housekeepingTask.updateMany({
        where: {
          id: taskId,
          hotelId,
          assignedToUserId: task.assignedToUserId,
          status: HousekeepingTaskStatus.PENDING,
        },
        data: {
          status: HousekeepingTaskStatus.IN_PROGRESS,
          startedAt: new Date(),
        },
      });

      if (taskUpdate.count !== 1) {
        throw new ConflictException(
          'This housekeeping task has changed. Refresh and try again.',
        );
      }

      const roomUpdate = await tx.room.updateMany({
        where: {
          id: task.roomId,
          hotelId,
          status: room.status,
        },
        data: { status: RoomStatus.CLEANING },
      });

      if (roomUpdate.count !== 1) {
        throw new ConflictException(
          'The room status changed. Refresh and try again.',
        );
      }

      await tx.housekeepingTaskEvent.create({
        data: {
          hotelId,
          taskId,
          actorUserId: userId,
          eventType: HousekeepingTaskEventType.STARTED,
          description: 'Housekeeping work started.',
        },
      });

      return tx.housekeepingTask.findUniqueOrThrow({
        where: { id: taskId },
        include: this.taskInclude(),
      });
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
      const completedAt = new Date();

      const taskUpdate = await tx.housekeepingTask.updateMany({
        where: {
          id: taskId,
          hotelId,
          assignedToUserId: task.assignedToUserId,
          status: HousekeepingTaskStatus.IN_PROGRESS,
        },
        data: {
          status: HousekeepingTaskStatus.COMPLETED,
          completedAt,
        },
      });

      if (taskUpdate.count !== 1) {
        throw new ConflictException(
          'This housekeeping task has already changed. Refresh and try again.',
        );
      }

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
        const roomUpdate = await tx.room.updateMany({
          where: {
            id: task.roomId,
            hotelId,
            status: RoomStatus.CLEANING,
          },
          data: { status: RoomStatus.AVAILABLE },
        });

        if (roomUpdate.count !== 1) {
          throw new ConflictException(
            'The room status changed during housekeeping completion. Refresh and try again.',
          );
        }
      }

      await tx.housekeepingTaskEvent.create({
        data: {
          hotelId,
          taskId,
          actorUserId: userId,
          eventType: HousekeepingTaskEventType.COMPLETED,
          description: 'Housekeeping task completed.',
        },
      });

      return tx.housekeepingTask.findUniqueOrThrow({
        where: { id: taskId },
        include: this.taskInclude(),
      });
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

    return this.prisma.$transaction(async (tx) => {
      const taskUpdate = await tx.housekeepingTask.updateMany({
        where: {
          id: taskId,
          hotelId,
          status: HousekeepingTaskStatus.PENDING,
        },
        data: { status: HousekeepingTaskStatus.CANCELLED },
      });

      if (taskUpdate.count !== 1) {
        throw new ConflictException(
          'The task has changed and can no longer be cancelled. Refresh and try again.',
        );
      }

      await tx.housekeepingTaskEvent.create({
        data: {
          hotelId,
          taskId,
          actorUserId: userId,
          eventType: HousekeepingTaskEventType.CANCELLED,
          description: 'Housekeeping task cancelled.',
        },
      });

      return tx.housekeepingTask.findUniqueOrThrow({
        where: { id: taskId },
        include: this.taskInclude(),
      });
    });
  }
}
