import { Type } from 'class-transformer';
import {
  IsDateString,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateBookingDto {
  /**
   * Hotel room type being reserved.
   */
  @IsString()
  @Matches(/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i)
  roomTypeId!: string;

  /**
   * Date-only values in YYYY-MM-DD format.
   */
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  checkInDate!: string;

  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  checkOutDate!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(20)
  numberOfRooms!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  adultCount!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(50)
  childCount?: number = 0;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  specialRequests?: string;
}
