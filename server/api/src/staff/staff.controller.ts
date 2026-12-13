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
import { CreateHotelStaffDto } from './dto/create-hotel-staff.dto';
import { UpdateHotelStaffDto } from './dto/update-hotel-staff.dto';
import { StaffService } from './staff.service';

@ApiTags('Hotel Staff Management')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('hotels/:hotelId/staff/members')
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Get()
  @ApiOperation({
    summary: 'List staff members of a hotel',
  })
  findAll(@CurrentUser() user: AuthUser, @Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.staffService.findAllForHotel(user.id, hotelId);
  }

  @Post()
  @ApiOperation({
    summary: 'Add an existing registered user to hotel staff',
  })
  addStaff(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() input: CreateHotelStaffDto,
  ) {
    return this.staffService.addStaff(user.id, hotelId, input);
  }

  @Patch(':membershipId')
  @ApiOperation({
    summary: 'Update hotel staff role or membership status',
  })
  updateStaff(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('membershipId', ParseUUIDPipe) membershipId: string,
    @Body() input: UpdateHotelStaffDto,
  ) {
    return this.staffService.updateStaff(user.id, hotelId, membershipId, input);
  }
}
