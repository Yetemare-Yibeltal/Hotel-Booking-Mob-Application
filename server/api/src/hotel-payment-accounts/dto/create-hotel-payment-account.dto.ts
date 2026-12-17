import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { HotelPaymentAccountType } from '../../generated/prisma';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateHotelPaymentAccountDto {
  @ApiProperty({ enum: HotelPaymentAccountType })
  @IsEnum(HotelPaymentAccountType)
  type!: HotelPaymentAccountType;

  @ApiProperty({ maxLength: 100 })
  @IsString()
  @MaxLength(100)
  providerName!: string;

  @ApiPropertyOptional({ maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  accountNumber?: string;

  @ApiPropertyOptional({ maxLength: 30 })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  phoneNumber?: string;

  @ApiProperty({ maxLength: 150 })
  @IsString()
  @MaxLength(150)
  accountHolderName!: string;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  instructions?: string | null;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(10000)
  displayOrder?: number;
}
