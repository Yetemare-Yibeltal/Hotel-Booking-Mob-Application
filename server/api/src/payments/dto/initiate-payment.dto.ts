import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { PaymentMethod } from '../../generated/prisma';

export class InitiatePaymentDto {
  @ApiProperty({
    enum: PaymentMethod,
    example: PaymentMethod.PAY_AT_HOTEL,
  })
  @IsEnum(PaymentMethod)
  method!: PaymentMethod;
}
