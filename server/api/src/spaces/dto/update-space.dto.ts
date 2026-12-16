import { ApiPropertyOptional } from '@nestjs/swagger';
import { SpaceCategory } from '../../generated/prisma';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateSpaceDto {
  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(120)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(120)
  nameAm?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(3000)
  description?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(3000)
  descriptionAm?: string | null;

  @ApiPropertyOptional({ enum: SpaceCategory })
  @IsOptional() @IsEnum(SpaceCategory)
  category?: SpaceCategory;

  @ApiPropertyOptional({ minimum: 1, maximum: 100000 })
  @IsOptional() @IsInt() @Min(1) @Max(100000)
  capacity?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(200)
  location?: string | null;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER)
  pricePerHourMinor?: number | null;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER)
  pricePerDayMinor?: number | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(3)
  currency?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsBoolean()
  isAvailable?: boolean;
}
