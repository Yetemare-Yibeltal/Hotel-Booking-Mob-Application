import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEmail, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class CreateSpaceBookingDto {
  @ApiProperty({ example: 'Abebe Kebede' })
  @IsString() @MaxLength(160)
  customerName!: string;

  @ApiPropertyOptional({ example: '+251911123456' })
  @IsOptional() @IsString() @MaxLength(32)
  customerPhone?: string | null;

  @ApiPropertyOptional({ example: 'guest@example.com' })
  @IsOptional() @IsEmail() @MaxLength(254)
  customerEmail?: string | null;

  @ApiProperty({ example: '2026-12-20T09:00:00.000Z' })
  @IsDateString()
  startAt!: string;

  @ApiProperty({ example: '2026-12-20T17:00:00.000Z' })
  @IsDateString()
  endAt!: string;

  @ApiProperty({ example: 80, minimum: 1 })
  @IsInt() @Min(1) @Max(100000)
  guestCount!: number;

  @ApiProperty({ example: 200000, minimum: 0, description: 'Agreed total in ETB santim.' })
  @IsInt() @Min(0) @Max(Number.MAX_SAFE_INTEGER)
  totalAmountMinor!: number;

  @ApiPropertyOptional()
  @IsOptional() @IsString() @MaxLength(2000)
  notes?: string | null;
}
