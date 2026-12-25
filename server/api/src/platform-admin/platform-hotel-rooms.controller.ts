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
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RoomStatus } from '../generated/prisma';
import { CreateRoomDto } from '../rooms/dto/create-room.dto';
import { UpdateRoomDto } from '../rooms/dto/update-room.dto';
import { PlatformAdminGuard } from './platform-admin.guard';
import { PlatformHotelRoomsService } from './platform-hotel-rooms.service';

@ApiTags('Platform Hotel Room Inventory')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PlatformAdminGuard)
@Controller('platform/admin/hotels/:hotelId/rooms')
export class PlatformHotelRoomsController {
  constructor(private readonly roomsService: PlatformHotelRoomsService) {}

  @Get()
  @ApiOperation({ summary: 'List physical rooms for a platform-managed hotel' })
  @ApiParam({ name: 'hotelId', description: 'Hotel UUID' })
  @ApiQuery({ name: 'roomTypeId', required: false })
  @ApiQuery({ name: 'status', required: false, enum: RoomStatus })
  findAll(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query('roomTypeId') roomTypeId?: string,
    @Query('status') status?: RoomStatus,
  ) {
    return this.roomsService.findAll(hotelId, roomTypeId, status);
  }

  @Get(':roomId')
  @ApiOperation({ summary: 'Get one physical room' })
  findOne(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomId', ParseUUIDPipe) roomId: string,
  ) {
    return this.roomsService.findOne(hotelId, roomId);
  }

  @Post()
  @ApiOperation({ summary: 'Register a physical room in a hotel' })
  create(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateRoomDto,
  ) {
    return this.roomsService.create(hotelId, user.id, dto);
  }

  @Patch(':roomId')
  @ApiOperation({ summary: 'Update physical room details' })
  update(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomId', ParseUUIDPipe) roomId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateRoomDto,
  ) {
    return this.roomsService.update(hotelId, roomId, user.id, dto);
  }
}
