import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AssignRoomsDto, ReleaseRoomsDto } from './dto';
import { RoomAssignmentsService } from './room-assignments.service';

@ApiTags('Hotel Room Assignments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('hotels/:hotelId/staff/bookings/:bookingId/room-assignments')
export class RoomAssignmentsController {
  constructor(private readonly roomAssignmentsService: RoomAssignmentsService) {}

  @Get()
  @ApiOperation({
    summary: 'View physical room assignments for a hotel booking',
  })
  @ApiParam({ name: 'hotelId', description: 'Hotel UUID' })
  @ApiParam({ name: 'bookingId', description: 'Booking UUID' })
  findAssignments(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
  ) {
    return this.roomAssignmentsService.findAssignmentsForBooking(
      user.id,
      hotelId,
      bookingId,
    );
  }

  @Post()
  @ApiOperation({
    summary: 'Assign physical hotel rooms to a confirmed booking',
  })
  assignRooms(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
    @Body() dto: AssignRoomsDto,
  ) {
    return this.roomAssignmentsService.assignRoomsForBooking(
      user.id,
      hotelId,
      bookingId,
      dto.roomIds,
    );
  }

  @Patch('release')
  @ApiOperation({
    summary: 'Release physical room assignments for a completed or cancelled booking',
  })
  releaseRooms(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
    @Body() dto: ReleaseRoomsDto,
  ) {
    return this.roomAssignmentsService.releaseRoomsForBooking(
      user.id,
      hotelId,
      bookingId,
      dto?.releaseReason,
    );
  }
}
