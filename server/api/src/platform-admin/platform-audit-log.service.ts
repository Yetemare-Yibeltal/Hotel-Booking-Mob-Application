import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';

export type CreatePlatformAuditLogInput = {
  actorUserId?: string | null;
  hotelId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
};

@Injectable()
export class PlatformAuditLogService {
  constructor(private readonly prisma: PrismaService) {}

  async record(input: CreatePlatformAuditLogInput, transaction?: Prisma.TransactionClient) {
    const database = transaction ?? this.prisma;

    return database.auditLog.create({
      data: {
        actorUserId: input.actorUserId ?? null,
        hotelId: input.hotelId ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
      },
    });
  }
}
