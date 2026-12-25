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
import { CreateRoomTypeDto } from '../room-types/dto/create-room-type.dto';
import { UpdateRoomTypeDto } from '../room-types/dto/update-room-type.dto';
import { PlatformAdminGuard } from './platform-admin.guard';
import { PlatformHotelRoomTypesService } from './platform-hotel-room-types.service';

@ApiTags('Platform Hotel Room Types')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PlatformAdminGuard)
@Controller('platform/admin/hotels/:hotelId/room-types')
export class PlatformHotelRoomTypesController {
  constructor(private readonly roomTypesService: PlatformHotelRoomTypesService) {}

  @Get()
  @ApiOperation({ summary: 'List room types for any platform-managed hotel' })
  @ApiParam({ name: 'hotelId', description: 'Hotel UUID' })
  findAll(@Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.roomTypesService.findAll(hotelId);
  }

  @Post()
  @ApiOperation({ summary: 'Create a room type for a hotel' })
  create(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateRoomTypeDto,
  ) {
    return this.roomTypesService.create(hotelId, user.id, dto);
  }

  @Patch(':roomTypeId')
  @ApiOperation({ summary: 'Update or deactivate a hotel room type' })
  update(
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomTypeId', ParseUUIDPipe) roomTypeId: string,
    @CurrentUser() user: AuthUser,
    @Body() dto: UpdateRoomTypeDto,
  ) {
    return this.roomTypesService.update(hotelId, roomTypeId, user.id, dto);
  }
}
