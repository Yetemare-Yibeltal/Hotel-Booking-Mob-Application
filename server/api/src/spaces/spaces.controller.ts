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
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser } from '../auth/auth.types';
import { CreateSpaceDto } from './dto/create-space.dto';
import { UpdateSpaceDto } from './dto/update-space.dto';
import { CreateSpaceBookingDto } from './dto/create-space-booking.dto';
import { UpdateSpaceBookingDto } from './dto/update-space-booking.dto';
import { SpacesService } from './spaces.service';

@ApiTags('Hotel Staff Spaces')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('hotels/:hotelId/staff/spaces')
export class SpacesController {
  constructor(private readonly spacesService: SpacesService) {}

  @Get()
  @ApiOperation({ summary: 'List spaces belonging to a hotel' })
  findAll(@CurrentUser() user: AuthUser, @Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.spacesService.findAllForHotel(user.id, hotelId);
  }

  @Get(':spaceId')
  @ApiOperation({ summary: 'Get a space and its active reservations' })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
  ) {
    return this.spacesService.findOneForHotel(user.id, hotelId, spaceId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a hotel space' })
  create(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() input: CreateSpaceDto,
  ) {
    return this.spacesService.createForHotel(user.id, hotelId, input);
  }

  @Patch(':spaceId')
  @ApiOperation({ summary: 'Update a hotel space' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() input: UpdateSpaceDto,
  ) {
    return this.spacesService.updateForHotel(user.id, hotelId, spaceId, input);
  }

  @Patch(':spaceId/deactivate')
  @ApiOperation({ summary: 'Deactivate a hotel space' })
  deactivate(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
  ) {
    return this.spacesService.deactivateForHotel(user.id, hotelId, spaceId);
  }

  @Get(':spaceId/bookings')
  @ApiOperation({ summary: 'List reservations for a hotel space' })
  findBookings(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
  ) {
    return this.spacesService.findBookingsForSpace(user.id, hotelId, spaceId);
  }

  @Post(':spaceId/bookings')
  @ApiOperation({ summary: 'Create a reservation for a hotel space' })
  createBooking(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Body() input: CreateSpaceBookingDto,
  ) {
    return this.spacesService.createBooking(user.id, hotelId, spaceId, input);
  }

  @Patch(':spaceId/bookings/:bookingId')
  @ApiOperation({ summary: 'Update a space reservation' })
  updateBooking(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('spaceId', ParseUUIDPipe) spaceId: string,
    @Param('bookingId', ParseUUIDPipe) bookingId: string,
    @Body() input: UpdateSpaceBookingDto,
  ) {
    return this.spacesService.updateBooking(user.id, hotelId, spaceId, bookingId, input);
  }
}
