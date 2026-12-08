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
import { CreateRoomTypeDto } from './dto/create-room-type.dto';
import { UpdateRoomTypeDto } from './dto/update-room-type.dto';
import { RoomTypesService } from './room-types.service';

@ApiTags('Hotel Staff Room Types')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('hotels/:hotelId/staff/room-types')
export class RoomTypesController {
  constructor(private readonly roomTypesService: RoomTypesService) {}

  @Get()
  @ApiOperation({
    summary: 'List room types for an authorized hotel',
  })
  @ApiParam({
    name: 'hotelId',
    description: 'Hotel UUID',
  })
  findAll(@CurrentUser() user: AuthUser, @Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.roomTypesService.findAllForHotel(user.id, hotelId);
  }

  @Get(':roomTypeId')
  @ApiOperation({
    summary: 'Get one room type belonging to an authorized hotel',
  })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomTypeId', ParseUUIDPipe) roomTypeId: string,
  ) {
    return this.roomTypesService.findOneForHotel(user.id, hotelId, roomTypeId);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a room type for an authorized hotel',
  })
  create(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() dto: CreateRoomTypeDto,
  ) {
    return this.roomTypesService.createForHotel(user.id, hotelId, dto);
  }

  @Patch(':roomTypeId')
  @ApiOperation({
    summary: 'Update a room type',
  })
  update(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomTypeId', ParseUUIDPipe) roomTypeId: string,
    @Body() dto: UpdateRoomTypeDto,
  ) {
    return this.roomTypesService.updateForHotel(user.id, hotelId, roomTypeId, dto);
  }

  @Patch(':roomTypeId/activate')
  @ApiOperation({
    summary: 'Activate a room type',
  })
  activate(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomTypeId', ParseUUIDPipe) roomTypeId: string,
  ) {
    return this.roomTypesService.activateForHotel(user.id, hotelId, roomTypeId);
  }

  @Patch(':roomTypeId/deactivate')
  @ApiOperation({
    summary: 'Deactivate a room type without deleting its history',
  })
  deactivate(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('roomTypeId', ParseUUIDPipe) roomTypeId: string,
  ) {
    return this.roomTypesService.deactivateForHotel(user.id, hotelId, roomTypeId);
  }
}
