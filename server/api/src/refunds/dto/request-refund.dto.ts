
import {
  IsInt,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RequestRefundDto {
  @ApiProperty({
    example: 250000,
    description: 'Requested refund amount in minor currency units.',
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  @Max(2_000_000_000)
  amountMinor!: number;

  @ApiProperty({
    example: 'Booking cancelled before check-in.',
    maxLength: 1000,
  })
  @IsString()
  @MaxLength(1000)
  reason!: string;
}
