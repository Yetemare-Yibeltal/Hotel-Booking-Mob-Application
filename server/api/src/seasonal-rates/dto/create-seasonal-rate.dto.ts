import { ApiProperty } from '@nestjs/swagger';
import {
  IsInt,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CreateSeasonalRateDto {
  @ApiProperty({ example: '55000000-0000-4000-8000-000000000001' })
  @IsUUID()
  roomTypeId!: string;

  @ApiProperty({ example: 'Christmas Season', maxLength: 100 })
  @IsString()
  @Length(1, 100)
  name!: string;

  @ApiProperty({ example: '2026-12-20', description: 'Inclusive start date in YYYY-MM-DD format.' })
  @IsString()
  @Matches(/^\\d{4}-\\d{2}-\\d{2}$/)
  startDate!: string;

  @ApiProperty({ example: '2027-01-05', description: 'Inclusive end date in YYYY-MM-DD format.' })
  @IsString()
  @Matches(/^\\d{4}-\\d{2}-\\d{2}$/)
  endDate!: string;

  @ApiProperty({
    example: 350000,
    description: 'Nightly price in minor currency units.',
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  pricePerNightMinor!: number;
}
