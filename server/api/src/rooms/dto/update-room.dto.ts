import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class UpdateRoomDto {
  @ApiPropertyOptional({
    description: 'New active room type belonging to this hotel.',
    format: 'uuid',
  })
  @IsOptional()
  @IsUUID()
  roomTypeId?: string;

  @ApiPropertyOptional({
    description: 'New physical room number, unique within this hotel.',
    example: '102',
    maxLength: 30,
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  roomNumber?: string;

  @ApiPropertyOptional({
    description: 'New floor number. Negative values may represent basement floors.',
    example: 2,
    minimum: -1000,
    maximum: 1000,
    nullable: true,
  })
  @IsOptional()
  @IsInt()
  @Min(-1000)
  @Max(1000)
  floor?: number | null;
}
