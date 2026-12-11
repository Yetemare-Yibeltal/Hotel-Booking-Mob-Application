import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class ReleaseRoomsDto {
  @ApiPropertyOptional({
    description: 'Optional explanation for releasing the assigned physical rooms.',
    example: 'Guest cancelled the reservation.',
    maxLength: 500,
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  releaseReason?: string;
}
