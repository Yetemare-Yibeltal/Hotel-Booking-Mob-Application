import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PaymentsService } from './payments.service';

@ApiTags('Hotel Staff Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('hotels/:hotelId/staff/payments')
export class HotelPaymentsController {
  constructor(
    private readonly paymentsService: PaymentsService,
  ) {}

  @Get('pending')
  @ApiOperation({
    summary: 'List pending payments for an authorized hotel',
  })
  @ApiParam({
    name: 'hotelId',
    description: 'Hotel UUID',
  })
  findPending(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
  ) {
    return this.paymentsService.findPendingForHotel(
      user.id,
      hotelId,
    );
  }

  @Patch(':paymentReference/verify')
  @ApiOperation({
    summary: 'Verify a payment and confirm its booking',
  })
  @ApiParam({
    name: 'hotelId',
    description: 'Hotel UUID',
  })
  @ApiParam({
    name: 'paymentReference',
    description: 'Payment reference',
  })
  verify(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('paymentReference') paymentReference: string,
  ) {
    return this.paymentsService.verifyForHotel(
      user.id,
      hotelId,
      paymentReference,
    );
  }
}
