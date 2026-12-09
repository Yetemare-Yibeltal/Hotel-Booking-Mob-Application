import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateHotelAmenityDto {
  @ApiPropertyOptional({
    example: true,
    description: 'Whether this amenity is currently available at the hotel.',
  })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiPropertyOptional({
    example: true,
    description: 'Whether the amenity is included in the room price.',
  })
  @IsOptional()
  @IsBoolean()
  isIncluded?: boolean;

  @ApiPropertyOptional({
    example: 50000,
    description: 'Additional charge in minor currency units.',
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(Number.MAX_SAFE_INTEGER)
  extraChargeMinor?: number | null;

  @ApiPropertyOptional({
    example: 'Available in the hotel restaurant.',
    maxLength: 1000,
  })
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}
