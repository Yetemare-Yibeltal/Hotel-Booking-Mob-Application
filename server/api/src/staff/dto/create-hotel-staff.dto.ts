import { IsEmail, IsEnum, IsOptional, IsString, MaxLength, Matches } from 'class-validator';
import { HotelRole } from '../../generated/prisma';

export class CreateHotelStaffDto {
  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  @Matches(/^\+?[0-9\s\-()]{7,30}$/, {
    message: 'Enter a valid phone number.',
  })
  phone?: string;

  @IsEnum(HotelRole)
  role!: HotelRole;
}
