
import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RespondToReviewDto {
  @ApiProperty({
    example: 'Thank you for sharing your experience. We appreciate your feedback.',
    minLength: 1,
    maxLength: 3000,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(3000)
  response!: string;
}
