import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import type { AuthUser } from '../auth/auth.types';
import { PlatformAdminGuard } from '../platform-admin/platform-admin.guard';
import {
  CreatePlatformSupportMessageDto,
  CreateSupportTicketDto,
  CreateSupportTicketMessageDto,
  PlatformSupportTicketsQueryDto,
  UpdateSupportTicketDto,
} from './dto';
import { SupportService } from './support.service';

@ApiTags('Support')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('support')
export class SupportController {
  constructor(private readonly supportService: SupportService) {}

  @Post('tickets')
  createTicket(@CurrentUser() user: AuthUser, @Body() dto: CreateSupportTicketDto) {
    return this.supportService.createTicket(user.id, dto);
  }

  @Get('tickets/me')
  getMyTickets(@CurrentUser() user: AuthUser) {
    return this.supportService.getMyTickets(user.id);
  }

  @Get('tickets/:ticketId')
  getMyTicket(@CurrentUser() user: AuthUser, @Param('ticketId') ticketId: string) {
    return this.supportService.getMyTicket(user.id, ticketId);
  }

  @Post('tickets/:ticketId/messages')
  addCustomerMessage(
    @CurrentUser() user: AuthUser,
    @Param('ticketId') ticketId: string,
    @Body() dto: CreateSupportTicketMessageDto,
  ) {
    return this.supportService.addCustomerMessage(user.id, ticketId, dto);
  }
}

@ApiTags('Platform Support')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PlatformAdminGuard)
@Controller('platform/admin/support')
export class PlatformSupportController {
  constructor(private readonly supportService: SupportService) {}

  @Get('summary')
  getSummary() {
    return this.supportService.getPlatformSummary();
  }

  @Get('tickets')
  getTickets(@Query() query: PlatformSupportTicketsQueryDto) {
    return this.supportService.getPlatformTickets(query);
  }

  @Get('tickets/:ticketId')
  getTicket(@Param('ticketId') ticketId: string) {
    return this.supportService.getPlatformTicket(ticketId);
  }

  @Post('tickets/:ticketId/messages')
  addMessage(
    @CurrentUser() user: AuthUser,
    @Param('ticketId') ticketId: string,
    @Body() dto: CreatePlatformSupportMessageDto,
  ) {
    return this.supportService.addPlatformMessage(user.id, ticketId, dto, dto.isInternal ?? false);
  }

  @Patch('tickets/:ticketId')
  updateTicket(@Param('ticketId') ticketId: string, @Body() dto: UpdateSupportTicketDto) {
    return this.supportService.updatePlatformTicket(ticketId, dto);
  }
}
