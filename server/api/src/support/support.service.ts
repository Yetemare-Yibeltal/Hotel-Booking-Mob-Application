import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { SupportTicketPriority, SupportTicketStatus } from '../generated/prisma';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateSupportTicketDto,
  CreateSupportTicketMessageDto,
  PlatformSupportTicketsQueryDto,
  UpdateSupportTicketDto,
} from './dto';

@Injectable()
export class SupportService {
  constructor(private readonly prisma: PrismaService) {}

  async createTicket(userId: string, dto: CreateSupportTicketDto) {
    if (dto.hotelId) {
      const hotel = await this.prisma.hotel.findUnique({
        where: { id: dto.hotelId },
        select: { id: true },
      });

      if (!hotel) {
        throw new NotFoundException('Hotel not found.');
      }
    }

    return this.prisma.supportTicket.create({
      data: {
        subject: dto.subject.trim(),
        description: dto.description.trim(),
        category: dto.category.trim(),
        customerId: userId,
        hotelId: dto.hotelId,
        messages: {
          create: {
            senderUserId: userId,
            body: dto.description.trim(),
            isInternal: false,
          },
        },
      },
      include: {
        messages: {
          where: { isInternal: false },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
  }

  async getMyTickets(userId: string) {
    return this.prisma.supportTicket.findMany({
      where: { customerId: userId },
      orderBy: { updatedAt: 'desc' },
      include: {
        messages: {
          where: { isInternal: false },
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });
  }

  async getMyTicket(userId: string, ticketId: string) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: {
        id: ticketId,
        customerId: userId,
      },
      include: {
        messages: {
          where: { isInternal: false },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }

    return ticket;
  }

  async addCustomerMessage(userId: string, ticketId: string, dto: CreateSupportTicketMessageDto) {
    const ticket = await this.prisma.supportTicket.findFirst({
      where: {
        id: ticketId,
        customerId: userId,
      },
      select: { id: true, status: true },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }

    if (
      ticket.status === SupportTicketStatus.CLOSED ||
      ticket.status === SupportTicketStatus.RESOLVED
    ) {
      throw new BadRequestException(
        'This ticket is closed or resolved. Please create a new ticket.',
      );
    }

    return this.prisma.supportTicketMessage.create({
      data: {
        ticketId,
        senderUserId: userId,
        body: dto.body.trim(),
        isInternal: false,
      },
    });
  }

  async getPlatformTickets(query: PlatformSupportTicketsQueryDto) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));

    const where = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.category
        ? { category: { equals: query.category, mode: 'insensitive' as const } }
        : {}),
      ...(query.search
        ? {
            OR: [
              { subject: { contains: query.search, mode: 'insensitive' as const } },
              { description: { contains: query.search, mode: 'insensitive' as const } },
              { category: { contains: query.search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [tickets, total] = await Promise.all([
      this.prisma.supportTicket.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          messages: {
            orderBy: { createdAt: 'desc' },
            take: 1,
          },
        },
      }),
      this.prisma.supportTicket.count({ where }),
    ]);

    return {
      data: tickets,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getPlatformTicket(ticketId: string) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      include: {
        messages: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }

    return ticket;
  }

  async addPlatformMessage(
    userId: string,
    ticketId: string,
    dto: CreateSupportTicketMessageDto,
    isInternal = false,
  ) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      select: { id: true, status: true },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }

    return this.prisma.supportTicketMessage.create({
      data: {
        ticketId,
        senderUserId: userId,
        body: dto.body.trim(),
        isInternal,
      },
    });
  }

  async updatePlatformTicket(ticketId: string, dto: UpdateSupportTicketDto) {
    const ticket = await this.prisma.supportTicket.findUnique({
      where: { id: ticketId },
      select: { id: true },
    });

    if (!ticket) {
      throw new NotFoundException('Support ticket not found.');
    }

    if (dto.assignedToId) {
      const assignee = await this.prisma.user.findUnique({
        where: { id: dto.assignedToId },
        select: { id: true },
      });

      if (!assignee) {
        throw new NotFoundException('Assigned user not found.');
      }
    }

    const data = {
      ...(dto.status !== undefined ? { status: dto.status } : {}),
      ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
      ...(dto.assignedToId !== undefined ? { assignedToId: dto.assignedToId } : {}),
      ...(dto.status === SupportTicketStatus.RESOLVED || dto.status === SupportTicketStatus.CLOSED
        ? { resolvedAt: new Date() }
        : dto.status !== undefined
          ? { resolvedAt: null }
          : {}),
    };

    return this.prisma.supportTicket.update({
      where: { id: ticketId },
      data,
    });
  }

  async getPlatformSummary() {
    const [openTickets, resolvedTickets, totalTickets, urgentTickets] = await Promise.all([
      this.prisma.supportTicket.count({
        where: {
          status: {
            in: [
              SupportTicketStatus.OPEN,
              SupportTicketStatus.IN_PROGRESS,
              SupportTicketStatus.WAITING_ON_CUSTOMER,
            ],
          },
        },
      }),
      this.prisma.supportTicket.count({
        where: {
          status: {
            in: [SupportTicketStatus.RESOLVED, SupportTicketStatus.CLOSED],
          },
        },
      }),
      this.prisma.supportTicket.count(),
      this.prisma.supportTicket.count({
        where: {
          priority: SupportTicketPriority.URGENT,
          status: {
            notIn: [SupportTicketStatus.RESOLVED, SupportTicketStatus.CLOSED],
          },
        },
      }),
    ]);

    return {
      openTickets,
      resolvedTickets,
      totalTickets,
      urgentTickets,
      averageResponseTimeMinutes: null,
    };
  }
}
