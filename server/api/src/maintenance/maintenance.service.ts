import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  HotelRole,
  MaintenanceTaskPriority,
  MaintenanceTaskStatus,
  RoomStatus,
} from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateMaintenanceTaskDto,
  UpdateMaintenanceAssignmentDto,
  UpdateMaintenanceStatusDto,
} from './dto';

const MANAGER_ROLES: HotelRole[] = [HotelRole.HOTEL_OWNER, HotelRole.HOTEL_MANAGER];

@Injectable()
export class MaintenanceService {
  constructor(private readonly prisma: PrismaService) {}

  private async authorizeMember(userId: string, hotelId: string) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        userId,
        hotelId,
        isActive: true,
        hotel: {
          deletedAt: null,
        },
        user: {
          isActive: true,
          deletedAt: null,
        },
      },
    });

    if (!membership) {
      throw new ForbiddenException('You do not have access to this hotel.');
    }

    return membership;
  }

  private async authorizeManager(userId: string, hotelId: string) {
    const membership = await this.authorizeMember(userId, hotelId);

    if (!MANAGER_ROLES.includes(membership.role)) {
      throw new ForbiddenException('Only hotel owners and managers can manage maintenance tasks.');
    }

    return membership;
  }

  private async validateAssignee(hotelId: string, assignedToUserId: string) {
    const membership = await this.prisma.hotelMembership.findFirst({
      where: {
        hotelId,
        userId: assignedToUserId,
        isActive: true,
        user: {
          isActive: true,
          deletedAt: null,
        },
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
      },
    });

    if (!membership) {
      throw new BadRequestException('The selected assignee is not an active member of this hotel.');
    }

    return membership;
  }

  private readonly taskInclude = {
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
          },
        },
      },
    },
    reportedBy: {
      select: {
        id: true,
        fullName: true,
        email: true,
      },
    },
    assignedTo: {
      select: {
        id: true,
        fullName: true,
        email: true,
        phone: true,
      },
    },
  };

  async findAll(
    userId: string,
    hotelId: string,
    filters?: {
      status?: MaintenanceTaskStatus;
      priority?: MaintenanceTaskPriority;
      roomId?: string;
    },
  ) {
    const membership = await this.authorizeMember(userId, hotelId);
    const isManager = MANAGER_ROLES.includes(membership.role);

    return this.prisma.maintenanceTask.findMany({
      where: {
        hotelId,
        ...(filters?.status ? { status: filters.status } : {}),
        ...(filters?.priority ? { priority: filters.priority } : {}),
        ...(filters?.roomId ? { roomId: filters.roomId } : {}),
        ...(!isManager ? { assignedToUserId: userId } : {}),
      },
      include: this.taskInclude,
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });
  }

  async findOne(userId: string, hotelId: string, taskId: string) {
    const membership = await this.authorizeMember(userId, hotelId);
    const isManager = MANAGER_ROLES.includes(membership.role);

    const task = await this.prisma.maintenanceTask.findFirst({
      where: {
        id: taskId,
        hotelId,
        ...(!isManager ? { assignedToUserId: userId } : {}),
      },
      include: this.taskInclude,
    });

    if (!task) {
      throw new NotFoundException('Maintenance task not found or you do not have access to it.');
    }

    return task;
  }

  async create(userId: string, hotelId: string, input: CreateMaintenanceTaskDto) {
    await this.authorizeManager(userId, hotelId);

    const room = await this.prisma.room.findFirst({
      where: {
        id: input.roomId,
        hotelId,
      },
      select: {
        id: true,
        status: true,
      },
    });

    if (!room) {
      throw new NotFoundException('The selected room does not belong to this hotel.');
    }

    if (
      room.status === RoomStatus.OCCUPIED ||
      room.status === RoomStatus.RESERVED ||
      room.status === RoomStatus.CLEANING
    ) {
      throw new BadRequestException(
        'Maintenance cannot be scheduled for an occupied, reserved, or cleaning room.',
      );
    }

    if (input.assignedToUserId) {
      await this.validateAssignee(hotelId, input.assignedToUserId);
    }

    const scheduledFor = input.scheduledFor ? new Date(input.scheduledFor) : undefined;

    if (scheduledFor && Number.isNaN(scheduledFor.getTime())) {
      throw new BadRequestException('Invalid maintenance schedule date.');
    }

    return this.prisma.maintenanceTask.create({
      data: {
        hotelId,
        roomId: input.roomId,
        reportedByUserId: userId,
        assignedToUserId: input.assignedToUserId,
        title: input.title.trim(),
        description: input.description?.trim(),
        category: input.category?.trim(),
        priority: input.priority ?? MaintenanceTaskPriority.NORMAL,
        scheduledFor,
        status: scheduledFor ? MaintenanceTaskStatus.SCHEDULED : MaintenanceTaskStatus.REPORTED,
      },
      include: this.taskInclude,
    });
  }

  async updateAssignment(
    userId: string,
    hotelId: string,
    taskId: string,
    input: UpdateMaintenanceAssignmentDto,
  ) {
    await this.authorizeManager(userId, hotelId);

    const task = await this.prisma.maintenanceTask.findFirst({
      where: {
        id: taskId,
        hotelId,
      },
    });

    if (!task) {
      throw new NotFoundException('Maintenance task not found.');
    }

    if (
      task.status === MaintenanceTaskStatus.COMPLETED ||
      task.status === MaintenanceTaskStatus.CANCELLED
    ) {
      throw new BadRequestException(
        'Completed or cancelled maintenance tasks cannot be reassigned.',
      );
    }

    if (input.assignedToUserId) {
      await this.validateAssignee(hotelId, input.assignedToUserId);
    }

    return this.prisma.maintenanceTask.update({
      where: {
        id: task.id,
      },
      data: {
        assignedToUserId: input.assignedToUserId ?? null,
      },
      include: this.taskInclude,
    });
  }

  async updateStatus(
    userId: string,
    hotelId: string,
    taskId: string,
    input: UpdateMaintenanceStatusDto,
  ) {
    const membership = await this.authorizeMember(userId, hotelId);
    const isManager = MANAGER_ROLES.includes(membership.role);

    const task = await this.prisma.maintenanceTask.findFirst({
      where: {
        id: taskId,
        hotelId,
        ...(!isManager ? { assignedToUserId: userId } : {}),
      },
    });

    if (!task) {
      throw new NotFoundException('Maintenance task not found or you do not have access to it.');
    }

    const nextStatus = input.status;

    if (
      task.status === MaintenanceTaskStatus.COMPLETED ||
      task.status === MaintenanceTaskStatus.CANCELLED
    ) {
      throw new BadRequestException('Completed or cancelled maintenance tasks cannot be changed.');
    }

    if (
      nextStatus === MaintenanceTaskStatus.REPORTED ||
      nextStatus === MaintenanceTaskStatus.SCHEDULED
    ) {
      if (!isManager) {
        throw new ForbiddenException(
          'Only hotel managers can return a task to its reported or scheduled state.',
        );
      }

      if (
        task.status !== MaintenanceTaskStatus.REPORTED &&
        task.status !== MaintenanceTaskStatus.SCHEDULED
      ) {
        throw new BadRequestException(
          'An active maintenance task cannot return to its initial state.',
        );
      }
    }

    if (nextStatus === MaintenanceTaskStatus.CANCELLED && !isManager) {
      throw new ForbiddenException('Only hotel managers can cancel maintenance tasks.');
    }

    if (
      nextStatus === MaintenanceTaskStatus.IN_PROGRESS &&
      task.status !== MaintenanceTaskStatus.REPORTED &&
      task.status !== MaintenanceTaskStatus.SCHEDULED
    ) {
      throw new BadRequestException('Only reported or scheduled tasks can be started.');
    }

    if (
      nextStatus === MaintenanceTaskStatus.COMPLETED &&
      task.status !== MaintenanceTaskStatus.IN_PROGRESS
    ) {
      throw new BadRequestException('Only in-progress maintenance tasks can be completed.');
    }

    return this.prisma.$transaction(async (tx) => {
      if (nextStatus === MaintenanceTaskStatus.IN_PROGRESS) {
        const room = await tx.room.findFirst({
          where: {
            id: task.roomId,
            hotelId,
          },
        });

        if (!room) {
          throw new NotFoundException('Maintenance room not found.');
        }

        if (
          room.status !== RoomStatus.AVAILABLE &&
          room.status !== RoomStatus.MAINTENANCE &&
          room.status !== RoomStatus.OUT_OF_SERVICE
        ) {
          throw new BadRequestException(
            'The room must be available or already under maintenance before this task can start.',
          );
        }

        await tx.room.update({
          where: {
            id: room.id,
          },
          data: {
            status: RoomStatus.MAINTENANCE,
          },
        });
      }

      const updatedTask = await tx.maintenanceTask.update({
        where: {
          id: task.id,
        },
        data: {
          status: nextStatus,
          ...(nextStatus === MaintenanceTaskStatus.IN_PROGRESS ? { startedAt: new Date() } : {}),
          ...(nextStatus === MaintenanceTaskStatus.COMPLETED
            ? {
                completedAt: new Date(),
                resolutionNotes: input.resolutionNotes?.trim(),
                costMinor: input.costMinor,
              }
            : {}),
        },
        include: this.taskInclude,
      });

      if (nextStatus === MaintenanceTaskStatus.COMPLETED) {
        const otherActiveTasks = await tx.maintenanceTask.count({
          where: {
            id: { not: task.id },
            hotelId,
            roomId: task.roomId,
            status: MaintenanceTaskStatus.IN_PROGRESS,
          },
        });

        if (otherActiveTasks === 0) {
          await tx.room.updateMany({
            where: {
              id: task.roomId,
              hotelId,
              status: RoomStatus.MAINTENANCE,
            },
            data: {
              status: RoomStatus.AVAILABLE,
            },
          });
        }
      }

      return updatedTask;
    });
  }
}
