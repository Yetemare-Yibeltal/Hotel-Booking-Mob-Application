import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PlatformRolesService {
  constructor(private readonly prisma: PrismaService) {}

  async list() {
    const [roles, totalRoles, totalAssignments] = await Promise.all([
      this.prisma.role.findMany({
        orderBy: { code: 'asc' },
        select: {
          id: true,
          code: true,
          name: true,
          createdAt: true,
          _count: {
            select: {
              users: true,
            },
          },
        },
      }),
      this.prisma.role.count(),
      this.prisma.userRole.count(),
    ]);

    return {
      summary: {
        totalRoles,
        totalAssignments,
      },
      roles: roles.map((role) => ({
        id: role.id,
        code: role.code,
        name: role.name,
        createdAt: role.createdAt,
        assignedUsers: role._count.users,
      })),
    };
  }
}
