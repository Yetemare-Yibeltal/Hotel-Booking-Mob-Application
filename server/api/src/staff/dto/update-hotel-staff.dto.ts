import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { HotelRole } from '../../generated/prisma';

export class UpdateHotelStaffDto {
  @IsOptional()
  @IsEnum(HotelRole)
  role?: HotelRole;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
