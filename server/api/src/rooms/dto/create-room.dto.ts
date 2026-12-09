import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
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

export class CreateRoomDto {
  @ApiProperty({
    description: 'ID of an active room type belonging to this hotel.',
    format: 'uuid',
  })
  @IsUUID()
  roomTypeId!: string;

  @ApiProperty({
    description: 'Physical room number, unique within this hotel.',
    example: '101',
    maxLength: 30,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  roomNumber!: string;

  @ApiPropertyOptional({
    description: 'Floor number. Negative values may represent basement floors.',
    example: 1,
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
