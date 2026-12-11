import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';

import { AuthUser } from '../auth/auth.types';
import { UpdateHotelProfileDto } from './dto/update-hotel-profile.dto';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { resolveLanguage } from '../common/utils/language.util';

import { HotelDashboardService } from './hotel-dashboard.service';
import { HotelDetailQueryDto } from './dto/hotel-detail.query.dto';
import { ListHotelsQueryDto } from './dto/list-hotels.query.dto';
import { HotelsService } from './hotels.service';

@ApiTags('hotels')
@Controller('hotels')
export class HotelsController {
  constructor(
    private readonly hotels: HotelsService,
    private readonly hotelDashboard: HotelDashboardService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'List published hotels (search, filter, pagination)',
  })
  list(@Query() query: ListHotelsQueryDto, @Req() request: Request) {
    const language = resolveLanguage(query.lang, request.headers['accept-language']);

    return this.hotels.list(query, language);
  }

  @Get(':slug')
  @ApiOperation({
    summary: 'Hotel details with its published room types',
  })
  detail(
    @Param('slug') slug: string,
    @Query() query: HotelDetailQueryDto,
    @Req() request: Request,
  ) {
    const language = resolveLanguage(query.lang, request.headers['accept-language']);

    return this.hotels.findBySlug(slug, language);
  }


  @Get(':hotelId/staff/profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get hotel profile for authorized hotel owners and managers',
  })
  getStaffProfile(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
  ) {
    return this.hotels.getStaffProfile(user.id, hotelId);
  }

  @Patch(':hotelId/staff/profile')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update hotel profile (hotel owners and managers only)',
  })
  updateProfile(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() input: UpdateHotelProfileDto,
  ) {
    return this.hotels.updateProfile(user.id, hotelId, input);
  }

  @Get(':hotelId/staff/dashboard-summary')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get dashboard summary for authorized hotel staff',
  })
  getDashboardSummary(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
  ) {
    return this.hotelDashboard.getSummary(user.id, hotelId);
  }
}
