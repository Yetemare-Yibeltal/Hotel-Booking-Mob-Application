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
import { ApiBearerAuth, ApiOperation, ApiParam, ApiQuery, ApiTags } from '@nestjs/swagger';
import { RoomStatus } from '../generated/prisma';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser } from '../auth/auth.types';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { UpdateRoomStatusDto } from './dto/update-room-status.dto';
import { RoomsService } from './rooms.service';

@ApiTags('Hotel Room Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('hotels/:hotelId/staff/rooms')
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Get()
  @ApiOperation({
    summary: 'List physical rooms belonging to a hotel',
  })
  @ApiParam({
    name: 'hotelId',
    description: 'Hotel UUID',
  })
  @ApiQuery({
    name: 'roomTypeId',
    required: false,
    description: 'Filter by room type UUID',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: RoomStatus,
    description: 'Filter by operational room status',
  })
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('roomTypeId') roomTypeId?: string,
    @Query('status') status?: RoomStatus,
  ) {
    return this.roomsService.findAllForHotel(user.id, hotelId, {
      roomTypeId,
      status,
    });
  }

  @Get(':roomId')
  @ApiOperation({
    summary: 'Get a physical room by ID',
  })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomId', ParseUUIDPipe) roomId: string,
  ) {
    return this.roomsService.findOneForHotel(user.id, hotelId, roomId);
  }

  @Post()
  @ApiOperation({
    summary: 'Register a physical room in a hotel',
  })
  create(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() dto: CreateRoomDto,
  ) {
    return this.roomsService.createForHotel(user.id, hotelId, dto);
  }

  @Patch(':roomId')
  @ApiOperation({
    summary: 'Update physical room details',
  })
  update(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Body() dto: UpdateRoomDto,
  ) {
    return this.roomsService.updateForHotel(user.id, hotelId, roomId, dto);
  }

  @Patch(':roomId/status')
  @ApiOperation({
    summary: 'Update the operational status of a physical room',
  })
  updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @Body() dto: UpdateRoomStatusDto,
  ) {
    return this.roomsService.updateStatusForHotel(user.id, hotelId, roomId, dto.status);
  }
}
