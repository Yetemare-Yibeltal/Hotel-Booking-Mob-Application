import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateReviewVisibilityDto {
  @ApiProperty({
    example: true,
    description: 'Whether the review should be publicly visible.',
  })
  @IsBoolean()
  isVisible!: boolean;
}
