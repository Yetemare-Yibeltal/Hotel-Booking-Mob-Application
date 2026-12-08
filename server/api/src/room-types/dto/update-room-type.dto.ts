import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Matches,
  Min,
} from 'class-validator';

export class UpdateRoomTypeDto {
  @ApiPropertyOptional({
    example: 'Deluxe Double Room',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @Length(1, 100)
  name?: string;

  @ApiPropertyOptional({
    example: 'ዴሉክስ ድርብ ክፍል',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  nameAm?: string | null;

  @ApiPropertyOptional({
    example: 'Spacious room with a comfortable double bed.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  descriptionAm?: string | null;

  @ApiPropertyOptional({
    example: 250000,
    description: 'Price in minor currency units.',
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  basePriceMinor?: number;

  @ApiPropertyOptional({
    example: 'ETB',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z]{3}$/)
  currency?: string;

  @ApiPropertyOptional({
    example: 2,
    minimum: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(20)
  maxAdults?: number;

  @ApiPropertyOptional({
    example: 1,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(20)
  maxChildren?: number;

  @ApiPropertyOptional({
    example: '1 Double Bed',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  bedConfig?: string | null;

  @ApiPropertyOptional({
    example: 32,
    minimum: 1,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(10000)
  sizeSqm?: number | null;

  @ApiPropertyOptional({
    example: true,
    description: 'Whether this room type is available for new bookings.',
  })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
