import { Controller, Get, Param, ParseUUIDPipe, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PlatformAdminGuard } from './platform-admin.guard';
import { PlatformAdminService } from './platform-admin.service';
import { PlatformBookingsService, type PlatformBookingsQuery } from './platform-bookings.service';
import { PlatformHotelsService, type PlatformHotelQuery } from './platform-hotels.service';
import { PlatformPaymentsService, type PlatformPaymentsQuery } from './platform-payments.service';

@ApiTags('platform-admin')
@ApiBearerAuth()
@Controller('platform/admin')
@UseGuards(JwtAuthGuard, PlatformAdminGuard)
export class PlatformAdminController {
  constructor(
    private readonly platformAdminService: PlatformAdminService,
    private readonly platformHotelsService: PlatformHotelsService,
    private readonly platformBookingsService: PlatformBookingsService,
    private readonly platformPaymentsService: PlatformPaymentsService,
  ) {}

  @Get('overview')
  @ApiOperation({
    summary: 'Get platform-wide administration overview',
  })
  getOverview() {
    return this.platformAdminService.getOverview();
  }

  @Get('hotels')
  @ApiOperation({
    summary: 'List all non-deleted hotels for platform administration',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  listHotels(@Query() query: PlatformHotelQuery) {
    return this.platformHotelsService.list(query);
  }

  @Get('hotels/:hotelId')
  @ApiOperation({
    summary: 'Get complete hotel details for platform administration',
  })
  getHotel(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.platformHotelsService.getById(hotelId);
  }

  @Get('bookings')
  @ApiOperation({
    summary: 'List platform-wide bookings',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiQuery({ name: 'hotelId', required: false, type: String })
  listBookings(@Query() query: PlatformBookingsQuery) {
    return this.platformBookingsService.list(query);
  }

  @Get('bookings/:bookingId')
  @ApiOperation({
    summary: 'Get complete booking details for platform administration',
  })
  getBooking(@Param('bookingId', ParseUUIDPipe) bookingId: string) {
    return this.platformBookingsService.getById(bookingId);
  }

  @Get('payments')
  @ApiOperation({
    summary: 'List platform-wide payments',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  listPayments(@Query() query: PlatformPaymentsQuery) {
    return this.platformPaymentsService.list(query);
  }

  @Get('payments/:paymentId')
  @ApiOperation({
    summary: 'Get complete payment details for platform administration',
  })
  getPayment(@Param('paymentId', ParseUUIDPipe) paymentId: string) {
    return this.platformPaymentsService.getById(paymentId);
  }
}
