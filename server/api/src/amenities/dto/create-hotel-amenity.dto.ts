import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateHotelAmenityDto {
  @ApiProperty({
    example: 'a2b7c8d0-1234-4567-8901-123456789abc',
    description: 'ID of an existing active amenity in the shared catalog.',
    format: 'uuid',
  })
  @IsUUID()
  amenityId!: string;

  @ApiPropertyOptional({
    example: true,
    default: true,
    description: 'Whether this amenity is currently available at the hotel.',
  })
  @IsOptional()
  @IsBoolean()
  isAvailable?: boolean;

  @ApiPropertyOptional({
    example: true,
    default: true,
    description: 'Whether the amenity is included in the room price.',
  })
  @IsOptional()
  @IsBoolean()
  isIncluded?: boolean;

  @ApiPropertyOptional({
    example: 50000,
    description:
      'Additional charge in minor currency units. Use null when there is no additional charge.',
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
