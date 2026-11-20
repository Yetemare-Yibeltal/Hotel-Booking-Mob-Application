import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

export class HotelDetailQueryDto {
  @ApiPropertyOptional({ enum: ['en', 'am'], description: 'Language of the returned text' })
  @IsOptional()
  @IsIn(['en', 'am'])
  lang?: 'en' | 'am';
}
