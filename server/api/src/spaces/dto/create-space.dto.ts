import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { SpaceCategory } from '../../generated/prisma';
import { IsBoolean, IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateSpaceDto {
  @ApiProperty({ example: 'Grand Conference Hall', maxLength: 120 })
  @IsString() @MaxLength(120)
  name!: string;

  @ApiPropertyOptional({ example: 'ታላቁ የስብሰባ አዳራሽ' })
  @IsOptional() @IsString() @MaxLength(120)
  nameAm?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(3000)
  description?: string | null;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(3000)
  descriptionAm?: string | null;

  @ApiProperty({ enum: SpaceCategory })
  @IsEnum(SpaceCategory)
  category!: SpaceCategory;

  @ApiProperty({ example: 150, minimum: 1, maximum: 100000 })
  @IsInt() @Min(1) @Max(100000)
  capacity!: number;

  @ApiPropertyOptional({ example: 'Ground floor, east wing' })
  @IsOptional() @IsString() @MaxLength(200)
  location?: string | null;

  @ApiPropertyOptional({ example: 25000, minimum: 0 })
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER)
  pricePerHourMinor?: number | null;

  @ApiPropertyOptional({ example: 150000, minimum: 0 })
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER)
  pricePerDayMinor?: number | null;

  @ApiPropertyOptional({ example: 'ETB', default: 'ETB' })
  @IsOptional() @IsString() @MaxLength(3)
  currency?: string;

  @ApiPropertyOptional({ example: true, default: true })
  @IsOptional() @IsBoolean()
  isAvailable?: boolean;
}
