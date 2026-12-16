import { ApiPropertyOptional } from '@nestjs/swagger';
import { SpaceBookingStatus } from '../../generated/prisma';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class UpdateSpaceBookingDto {
  @ApiPropertyOptional({ enum: SpaceBookingStatus })
  @IsOptional() @IsEnum(SpaceBookingStatus)
  status?: SpaceBookingStatus;

  @ApiPropertyOptional({ minimum: 1, maximum: 100000 })
  @IsOptional() @IsInt() @Min(1) @Max(100000)
  guestCount?: number;

  @ApiPropertyOptional({ minimum: 0 })
  @IsOptional() @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER)
  totalAmountMinor?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(2000)
  notes?: string | null;
}
