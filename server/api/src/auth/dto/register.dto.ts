import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ETHIOPIAN_PHONE_PATTERN } from '../../common/utils/phone.util';

export class RegisterDto {
  @ApiProperty({ example: 'Abebe Kebede' })
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  fullName: string;

  @ApiPropertyOptional({ example: 'abebe@example.com' })
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @ApiPropertyOptional({ example: '0911223344' })
  @IsOptional()
  @Matches(ETHIOPIAN_PHONE_PATTERN, { message: 'phone must be a valid Ethiopian mobile number' })
  phone?: string;

  @ApiProperty({ minLength: 8, maxLength: 72 })
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;

  @ApiPropertyOptional({ enum: ['EN', 'AM'], default: 'EN' })
  @IsOptional()
  @IsIn(['EN', 'AM'])
  preferredLanguage?: 'EN' | 'AM';
}
