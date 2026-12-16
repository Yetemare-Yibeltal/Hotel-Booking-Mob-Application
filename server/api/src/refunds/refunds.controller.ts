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

import { RequestRefundDto } from './dto/request-refund.dto';
import { ReviewRefundDto } from './dto/review-refund.dto';
import { RefundsService } from './refunds.service';

@ApiTags('Refunds')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class RefundsController {
  constructor(private readonly refundsService: RefundsService) {}

  @Post('payments/:paymentReference/refunds')
  @ApiOperation({
    summary: 'Request a refund for a paid payment',
  })
  requestRefund(
    @CurrentUser() user: AuthUser,
    @Param('paymentReference') paymentReference: string,
    @Body() dto: RequestRefundDto,
  ) {
    return this.refundsService.requestForCustomer(
      user.id,
      paymentReference,
      dto.amountMinor,
      dto.reason,
    );
  }

  @Get('hotels/:hotelId/staff/refunds')
  @ApiOperation({
    summary: 'List refunds for a hotel',
  })
  findHotelRefunds(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
  ) {
    return this.refundsService.findForHotel(user.id, hotelId);
  }

  @Patch('hotels/:hotelId/staff/refunds/:refundId/review')
  @ApiOperation({
    summary: 'Approve or reject a refund request',
  })
  reviewRefund(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('refundId', ParseUUIDPipe) refundId: string,
    @Body() dto: ReviewRefundDto,
  ) {
    return this.refundsService.reviewForHotel(
      user.id,
      hotelId,
      refundId,
      dto.decision,
      dto.reviewNotes,
    );
  }

  @Patch('hotels/:hotelId/staff/refunds/:refundId/process')
  @ApiOperation({
    summary: 'Record that an approved refund has been returned',
  })
  markRefundProcessed(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('refundId', ParseUUIDPipe) refundId: string,
  ) {
    return this.refundsService.markProcessedForHotel(user.id, hotelId, refundId);
  }
}
