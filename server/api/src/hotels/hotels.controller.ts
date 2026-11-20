import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Request } from 'express';
import { resolveLanguage } from '../common/utils/language.util';
import { HotelDetailQueryDto } from './dto/hotel-detail.query.dto';
import { ListHotelsQueryDto } from './dto/list-hotels.query.dto';
import { HotelsService } from './hotels.service';

// Public endpoints: no login needed. Only published hotels are ever returned.
@ApiTags('hotels')
@Controller('hotels')
export class HotelsController {
  constructor(private readonly hotels: HotelsService) {}

  @Get()
  @ApiOperation({ summary: 'List published hotels (search, filter, pagination)' })
  list(@Query() query: ListHotelsQueryDto, @Req() request: Request) {
    const language = resolveLanguage(query.lang, request.headers['accept-language']);
    return this.hotels.list(query, language);
  }

  @Get(':slug')
  @ApiOperation({ summary: 'Hotel details with its published room types' })
  detail(
    @Param('slug') slug: string,
    @Query() query: HotelDetailQueryDto,
    @Req() request: Request,
  ) {
    const language = resolveLanguage(query.lang, request.headers['accept-language']);
    return this.hotels.findBySlug(slug, language);
  }
}
