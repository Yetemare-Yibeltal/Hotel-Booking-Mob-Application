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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { BookingStatus } from '../generated/prisma';
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { BookingsService } from './bookings.service';
import { StaffBookingActionsService } from './staff-booking-actions.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { CancelBookingDto } from './dto/cancel-booking.dto';

interface HotelBookingListQuery {
  page?: string;
  limit?: string;
  search?: string;
  status?: string;
  checkInFrom?: string;
  checkInTo?: string;
}

interface UpdateStaffBookingStatusDto {
  status: BookingStatus;
}

@ApiTags('Bookings')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class BookingsController {
  constructor(
    private readonly bookingsService: BookingsService,
    private readonly staffBookingActionsService: StaffBookingActionsService,
  ) {}

  @Post('hotels/:slug/bookings')
  @ApiOperation({ summary: 'Create a customer hotel booking' })
  create(
    @Param('slug') slug: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookingsService.create(slug, user.id, dto);
  }

  @Get('bookings/my')
  @ApiOperation({ summary: 'List the authenticated customer bookings' })
  findMine(@CurrentUser() user: AuthUser) {
    return this.bookingsService.findMine(user.id);
  }

  @Get('bookings/my/:reference')
  @ApiOperation({ summary: 'Get one of my bookings' })
  findOne(@CurrentUser() user: AuthUser, @Param('reference') reference: string) {
    return this.bookingsService.findOneMine(user.id, reference);
  }

  @Patch('bookings/my/:reference/cancel')
  @ApiOperation({ summary: 'Cancel one of my eligible bookings' })
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('reference') reference: string,
    @Body() dto: CancelBookingDto,
  ) {
    return this.bookingsService.cancelMine(user.id, reference, dto);
  }

  @Get('hotels/:hotelId/staff/bookings/:bookingId')
  @ApiOperation({ summary: 'Get one booking for authorized hotel staff' })
  findOneForHotelStaff(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
  ) {
    return this.bookingsService.findOneForHotelStaff(user.id, hotelId, bookingId);
  }

  @Get('hotels/:hotelId/staff/bookings')
  @ApiOperation({ summary: 'List bookings for authorized hotel staff' })
  findForHotelStaff(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query() query: HotelBookingListQuery,
  ) {
    return this.bookingsService.findForHotelStaff(user.id, hotelId, query);
  }

  @Patch('hotels/:hotelId/staff/bookings/:bookingId/status')
  @ApiOperation({
    summary: 'Check in or check out a guest booking',
  })
  updateStaffBookingStatus(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
    @Body() dto: UpdateStaffBookingStatusDto,
  ) {
    return this.staffBookingActionsService.transitionBooking(
      user.id,
      hotelId,
      bookingId,
      dto.status,
    );
  }
}
