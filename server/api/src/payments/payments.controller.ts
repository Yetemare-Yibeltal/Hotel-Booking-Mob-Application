import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { InitiatePaymentDto } from './dto/initiate-payment.dto';
import { PaymentsService } from './payments.service';

@ApiTags('Customer Payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('bookings/my/:reference/payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @ApiOperation({ summary: 'Initiate a payment for a customer booking' })
  initiate(
    @CurrentUser() user: AuthUser,
    @Param('reference') reference: string,
    @Body() dto: InitiatePaymentDto,
  ) {
    return this.paymentsService.initiate(user.id, reference, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List payments for a customer booking' })
  findMine(
    @CurrentUser() user: AuthUser,
    @Param('reference') reference: string,
  ) {
    return this.paymentsService.findMine(user.id, reference);
  }
}
