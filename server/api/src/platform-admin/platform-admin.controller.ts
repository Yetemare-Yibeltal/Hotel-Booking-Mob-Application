import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { HotelRole } from '../generated/prisma';

import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';
import type { AuthUser } from '../auth/auth.types';
import { PlatformAdminGuard } from './platform-admin.guard';
import { PlatformAdminService } from './platform-admin.service';
import { PlatformAuditLogService } from './platform-audit-log.service';
import { PlatformBookingsService, type PlatformBookingsQuery } from './platform-bookings.service';
import {
  PlatformCustomersService,
  type PlatformCustomersQuery,
} from './platform-customers.service';
import {
  PlatformHotelCreationService,
  type CreatePlatformHotelInput,
} from './platform-hotel-creation.service';
import { PlatformHotelStatusService } from './platform-hotel-status.service';
import { PlatformHotelProfileService } from './platform-hotel-profile.service';
import { UpdatePlatformHotelProfileDto } from './dto/update-platform-hotel-profile.dto';
import {
  PlatformHotelStaffService,
  type AssignPlatformHotelStaffInput,
  type PlatformHotelStaffQuery,
} from './platform-hotel-staff.service';
import {
  PlatformHotelsService,
  type PlatformHotelApplicationsQuery,
  type PlatformHotelQuery,
} from './platform-hotels.service';
import { PlatformPaymentsService, type PlatformPaymentsQuery } from './platform-payments.service';
import { PlatformRefundsService, type PlatformRefundsQuery } from './platform-refunds.service';
import { PlatformRolesService } from './platform-roles.service';
import { PlatformReviewsService, type PlatformReviewsQuery } from './platform-reviews.service';
import { UpdateReviewVisibilityDto } from '../reviews/dto/update-review-visibility.dto';

class ChangeHotelStatusDto {
  status!: string;
}

class AssignHotelStaffDto implements AssignPlatformHotelStaffInput {
  userId!: string;
  role!: HotelRole;
}

class ChangeHotelStaffStatusDto {
  isActive!: boolean;
}

@ApiTags('platform-admin')
@ApiBearerAuth()
@Controller('platform/admin')
@UseGuards(JwtAuthGuard, PlatformAdminGuard)
export class PlatformAdminController {
  constructor(
    private readonly platformAdminService: PlatformAdminService,
    private readonly platformHotelsService: PlatformHotelsService,
    private readonly platformHotelCreationService: PlatformHotelCreationService,
    private readonly platformHotelProfileService: PlatformHotelProfileService,
    private readonly platformHotelStatusService: PlatformHotelStatusService,
    private readonly platformBookingsService: PlatformBookingsService,
    private readonly platformPaymentsService: PlatformPaymentsService,
    private readonly platformRefundsService: PlatformRefundsService,
    private readonly platformCustomersService: PlatformCustomersService,
    private readonly platformRolesService: PlatformRolesService,
    private readonly platformReviewsService: PlatformReviewsService,
    private readonly platformHotelStaffService: PlatformHotelStaffService,
    private readonly platformAuditLogService: PlatformAuditLogService,
  ) {}

  @Get('audit-logs')
  @ApiOperation({ summary: 'List platform-wide audit logs' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  listAuditLogs(@Query('page') page?: string, @Query('limit') limit?: string) {
    return this.platformAuditLogService.list(
      page ? Number(page) : 1,
      limit ? Number(limit) : 50,
    );
  }

  @Get('overview')
  @ApiOperation({ summary: 'Get platform-wide administration overview' })
  getOverview() {
    return this.platformAdminService.getOverview();
  }

  @Get('roles')
  @ApiOperation({ summary: 'List platform roles and assigned user counts' })
  listRoles() {
    return this.platformRolesService.list();
  }

  @Get('hotels')
  @ApiOperation({ summary: 'List all non-deleted hotels for platform administration' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  listHotels(@Query() query: PlatformHotelQuery) {
    return this.platformHotelsService.list(query);
  }

  @Post('hotels')
  @ApiOperation({ summary: 'Register a new hotel as a draft' })
  createHotel(@Body() body: CreatePlatformHotelInput) {
    return this.platformHotelCreationService.create(body);
  }

  @Get('hotels/:hotelId')
  @ApiOperation({ summary: 'Get complete hotel details for platform administration' })
  getHotel(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.platformHotelsService.getById(hotelId);
  }

  @Patch('hotels/:hotelId')
  @ApiOperation({ summary: 'Update a hotel profile for platform administration' })
  updateHotelProfile(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() body: UpdatePlatformHotelProfileDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.platformHotelProfileService.update(hotelId, user.id, body);
  }

  @Get('hotels/:hotelId/staff/users')
  @ApiOperation({ summary: 'Search active users for hotel staff assignment' })
  @ApiQuery({ name: 'q', required: false, type: String })
  searchHotelStaffUsers(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query() query: PlatformHotelStaffQuery,
  ) {
    return this.platformHotelStaffService.searchUsers(hotelId, query);
  }

  @Get('hotels/:hotelId/staff')
  @ApiOperation({ summary: 'List all hotel staff memberships' })
  listHotelStaff(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.platformHotelStaffService.list(hotelId);
  }

  @Post('hotels/:hotelId/staff')
  @ApiOperation({ summary: 'Assign an existing user to a hotel staff role' })
  assignHotelStaff(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() body: AssignHotelStaffDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.platformHotelStaffService.assign(hotelId, body, user.id);
  }

  @Patch('hotels/:hotelId/staff/:membershipId/status')
  @ApiOperation({ summary: 'Activate or deactivate a hotel staff membership' })
  changeHotelStaffStatus(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @Body() body: ChangeHotelStaffStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.platformHotelStaffService.setActive(
      hotelId,
      membershipId,
      body.isActive,
      user.id,
    );
  }

  @Patch('hotels/:hotelId/status')
  @ApiOperation({ summary: 'Change the operational status of a hotel' })
  changeHotelStatus(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() body: ChangeHotelStatusDto,
  ) {
    return this.platformHotelStatusService.changeStatus(hotelId, body.status);
  }

  @Get('hotel-applications')
  @ApiOperation({ summary: 'List hotel applications for platform administration' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  listHotelApplications(@Query() query: PlatformHotelApplicationsQuery) {
    return this.platformHotelsService.listApplications(query);
  }

  @Get('hotel-applications/:applicationId')
  @ApiOperation({ summary: 'Get hotel application details for platform administration' })
  getHotelApplication(@Param('applicationId', ParseUUIDPipe) applicationId: string) {
    return this.platformHotelsService.getApplicationById(applicationId);
  }

  @Patch('hotel-applications/:applicationId/approve')
  @ApiOperation({ summary: 'Approve a pending hotel application' })
  approveHotelApplication(@Param('applicationId', ParseUUIDPipe) applicationId: string) {
    return this.platformHotelsService.approveApplication(applicationId);
  }

  @Patch('hotel-applications/:applicationId/reject')
  @ApiOperation({ summary: 'Reject a pending hotel application' })
  rejectHotelApplication(@Param('applicationId', ParseUUIDPipe) applicationId: string) {
    return this.platformHotelsService.rejectApplication(applicationId);
  }

  @Get('bookings')
  @ApiOperation({ summary: 'List platform-wide bookings' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiQuery({ name: 'hotelId', required: false, type: String })
  listBookings(@Query() query: PlatformBookingsQuery) {
    return this.platformBookingsService.list(query);
  }

  @Get('bookings/:bookingId')
  @ApiOperation({ summary: 'Get complete booking details for platform administration' })
  getBooking(@Param('bookingId', ParseUUIDPipe) bookingId: string) {
    return this.platformBookingsService.getById(bookingId);
  }

  @Get('payments')
  @ApiOperation({ summary: 'List platform-wide payments' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  listPayments(@Query() query: PlatformPaymentsQuery) {
    return this.platformPaymentsService.list(query);
  }

  @Get('payments/:paymentId')
  @ApiOperation({ summary: 'Get complete payment details for platform administration' })
  getPayment(@Param('paymentId', ParseUUIDPipe) paymentId: string) {
    return this.platformPaymentsService.getById(paymentId);
  }

  @Get('refunds')
  @ApiOperation({ summary: 'List platform-wide refunds' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  listRefunds(@Query() query: PlatformRefundsQuery) {
    return this.platformRefundsService.list(query);
  }

  @Get('refunds/:refundId')
  @ApiOperation({ summary: 'Get complete refund details for platform administration' })
  getRefund(@Param('refundId', ParseUUIDPipe) refundId: string) {
    return this.platformRefundsService.getById(refundId);
  }

  @Get('customers')
  @ApiOperation({ summary: 'List customer accounts for platform administration' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  listCustomers(@Query() query: PlatformCustomersQuery) {
    return this.platformCustomersService.list(query);
  }

  @Get('customers/:customerId')
  @ApiOperation({ summary: 'Get customer profile and recent bookings' })
  getCustomer(@Param('customerId', ParseUUIDPipe) customerId: string) {
    return this.platformCustomersService.getById(customerId);
  }

  @Get('reviews')
  @ApiOperation({ summary: 'List platform-wide customer reviews' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'q', required: false, type: String })
  @ApiQuery({ name: 'hotelId', required: false, type: String })
  @ApiQuery({ name: 'rating', required: false, type: Number })
  @ApiQuery({ name: 'isVisible', required: false, type: Boolean })
  listReviews(@Query() query: PlatformReviewsQuery) {
    return this.platformReviewsService.list(query);
  }

  @Get('reviews/:reviewId')
  @ApiOperation({ summary: 'Get complete review details for platform administration' })
  getReview(@Param('reviewId', ParseUUIDPipe) reviewId: string) {
    return this.platformReviewsService.getById(reviewId);
  }

  @Patch('reviews/:reviewId/visibility')
  @ApiOperation({ summary: 'Change the public visibility of a customer review' })
  updatePlatformReviewVisibility(
    @Param('reviewId', ParseUUIDPipe) reviewId: string,
    @Body() dto: UpdateReviewVisibilityDto,
  ) {
    return this.platformReviewsService.setVisibility(reviewId, dto.isVisible);
  }

}
