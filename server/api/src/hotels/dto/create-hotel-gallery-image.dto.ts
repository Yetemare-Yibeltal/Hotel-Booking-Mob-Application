import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateHotelGalleryImageDto {
  @ApiProperty({
    example: 'https://images.example.com/hotels/grace-hotel/exterior.jpg',
    description: 'Public HTTPS or HTTP URL of an image stored by an image provider.',
    maxLength: 2048,
  })
  @IsString()
  @MaxLength(2048)
  @IsUrl({ require_protocol: true })
  imageUrl!: string;

  @ApiPropertyOptional({
    example: 'Exterior view of the hotel',
    maxLength: 300,
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  altText?: string | null;

  @ApiPropertyOptional({
    example: 'Welcome to our hotel',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  caption?: string | null;

  @ApiPropertyOptional({
    example: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isCover?: boolean;

  @ApiPropertyOptional({
    example: 0,
    default: 0,
    minimum: 0,
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10000)
  sortOrder?: number;
}
