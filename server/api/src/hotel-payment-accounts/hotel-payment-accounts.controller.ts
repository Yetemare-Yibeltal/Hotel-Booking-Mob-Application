import {
  Body,
  Controller,
  Delete,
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
import { CreateHotelPaymentAccountDto } from './dto/create-hotel-payment-account.dto';
import { UpdateHotelPaymentAccountDto } from './dto/update-hotel-payment-account.dto';
import { HotelPaymentAccountsService } from './hotel-payment-accounts.service';

@ApiTags('Hotel Payment Accounts')
@Controller()
export class HotelPaymentAccountsController {
  constructor(private readonly accounts: HotelPaymentAccountsService) {}

  @Get('hotels/:slug/payment-accounts')
  @ApiOperation({
    summary: 'List active payment accounts for a published hotel',
  })
  @ApiParam({ name: 'slug', description: 'Published hotel slug' })
  findActiveForCustomer(@Param('slug') slug: string) {
    return this.accounts.findActiveForCustomer(slug);
  }

  @Get('hotels/:hotelId/staff/payment-accounts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'List payment accounts for an authorized hotel owner or manager',
  })
  findForStaff(@CurrentUser() user: AuthUser, @Param('hotelId', ParseUUIDPipe) hotelId: string) {
    return this.accounts.findForStaff(user.id, hotelId);
  }

  @Post('hotels/:hotelId/staff/payment-accounts')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Create a bank transfer or Telebirr account',
  })
  create(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() dto: CreateHotelPaymentAccountDto,
  ) {
    return this.accounts.create(user.id, hotelId, dto);
  }

  @Patch('hotels/:hotelId/staff/payment-accounts/:accountId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update or activate/deactivate a hotel payment account',
  })
  update(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('accountId', ParseUUIDPipe) accountId: string,
    @Body() dto: UpdateHotelPaymentAccountDto,
  ) {
    return this.accounts.update(user.id, hotelId, accountId, dto);
  }

  @Delete('hotels/:hotelId/staff/payment-accounts/:accountId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Delete a hotel payment account',
  })
  remove(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('accountId', ParseUUIDPipe) accountId: string,
  ) {
    return this.accounts.remove(user.id, hotelId, accountId);
  }
}
