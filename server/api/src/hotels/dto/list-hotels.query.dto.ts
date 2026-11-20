import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class ListHotelsQueryDto {
  @ApiPropertyOptional({ description: 'Search in hotel name (English or Amharic) and city' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  @ApiPropertyOptional({ example: 'Addis Ababa' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ enum: ['en', 'am'], description: 'Language of the returned text' })
  @IsOptional()
  @IsIn(['en', 'am'])
  lang?: 'en' | 'am';

  @ApiPropertyOptional({ enum: ['name', 'newest'], default: 'name' })
  @IsOptional()
  @IsIn(['name', 'newest'])
  sort?: 'name' | 'newest';

  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 10, minimum: 1, maximum: 50 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit?: number;
}
