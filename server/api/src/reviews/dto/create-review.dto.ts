import { IsInt, IsOptional, IsString, IsUUID, Max, MaxLength, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateReviewDto {
  @ApiProperty({
    example: 'a3e7c1d2-1234-4567-8901-123456789abc',
    description: 'ID of the completed booking being reviewed.',
  })
  @IsUUID()
  bookingId!: string;

  @ApiProperty({
    example: 5,
    minimum: 1,
    maximum: 5,
    description: 'Customer rating from 1 to 5.',
  })
  @IsInt()
  @Min(1)
  @Max(5)
  rating!: number;

  @ApiPropertyOptional({
    example: 'Wonderful stay',
    maxLength: 150,
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  title?: string;

  @ApiProperty({
    example: 'The room was clean and the staff were very helpful.',
    maxLength: 3000,
  })
  @IsString()
  @MaxLength(3000)
  comment!: string;
}
