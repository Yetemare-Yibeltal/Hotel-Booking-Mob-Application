import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class UpdateSeasonalRateDto {
  @ApiPropertyOptional({ example: '55000000-0000-4000-8000-000000000001' })
  @IsOptional()
  @IsUUID()
  roomTypeId?: string;

  @ApiPropertyOptional({ example: 'Holiday Season', maxLength: 100 })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  name?: string;

  @ApiPropertyOptional({ example: '2026-12-20' })
  @IsOptional()
  @IsString()
  @Matches(/^\\d{4}-\\d{2}-\\d{2}$/)
  startDate?: string;

  @ApiPropertyOptional({ example: '2027-01-05' })
  @IsOptional()
  @IsString()
  @Matches(/^\\d{4}-\\d{2}-\\d{2}$/)
  endDate?: string;

  @ApiPropertyOptional({ example: 350000, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(Number.MAX_SAFE_INTEGER)
  pricePerNightMinor?: number;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
