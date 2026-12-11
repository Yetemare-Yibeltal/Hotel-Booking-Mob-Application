import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsUUID,
} from 'class-validator';

export class AssignRoomsDto {
  @ApiProperty({
    description:
      'Physical room IDs to assign to the booking. The number of rooms must match the booking reservation.',
    type: [String],
    format: 'uuid',
    minItems: 1,
    maxItems: 20,
    uniqueItems: true,
    example: [
      '550e8400-e29b-41d4-a716-446655440000',
    ],
  })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  roomIds!: string[];
}
