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
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { SeasonalRatesService } from './seasonal-rates.service';
import { CreateSeasonalRateDto } from './dto/create-seasonal-rate.dto';
import { UpdateSeasonalRateDto } from './dto/update-seasonal-rate.dto';

@ApiTags('Hotel Staff Seasonal Rates')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('hotels/:hotelId/staff/seasonal-rates')
export class SeasonalRatesController {
  constructor(private readonly seasonalRatesService: SeasonalRatesService) {}

  @Get()
  @ApiOperation({ summary: 'List seasonal rates for an authorized hotel' })
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
  ) {
    return this.seasonalRatesService.findAllForHotel(user.id, hotelId);
  }

  @Get(':seasonalRateId')
  @ApiOperation({ summary: 'Get a seasonal rate' })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('seasonalRateId', ParseUUIDPipe) seasonalRateId: string,
  ) {
    return this.seasonalRatesService.findOneForHotel(
      user.id,
      hotelId,
      seasonalRateId,
    );
  }

  @Post()
  @ApiOperation({ summary: 'Create a seasonal rate' })
  create(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() input: CreateSeasonalRateDto,
  ) {
    return this.seasonalRatesService.createForHotel(user.id, hotelId, input);
  }

  @Patch(':seasonalRateId')
  @ApiOperation({ summary: 'Update a seasonal rate' })
  update(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('seasonalRateId', ParseUUIDPipe) seasonalRateId: string,
    @Body() input: UpdateSeasonalRateDto,
  ) {
    return this.seasonalRatesService.updateForHotel(
      user.id,
      hotelId,
      seasonalRateId,
      input,
    );
  }

  @Patch(':seasonalRateId/deactivate')
  @ApiOperation({ summary: 'Deactivate a seasonal rate' })
  deactivate(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('seasonalRateId', ParseUUIDPipe) seasonalRateId: string,
  ) {
    return this.seasonalRatesService.deactivateForHotel(
      user.id,
      hotelId,
      seasonalRateId,
    );
  }
}
