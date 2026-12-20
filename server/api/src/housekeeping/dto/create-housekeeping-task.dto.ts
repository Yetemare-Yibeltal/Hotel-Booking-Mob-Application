import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';
import { HousekeepingTaskPriority } from '../../generated/prisma';

export class CreateHousekeepingTaskDto {
  @IsUUID()
  roomId!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(2)
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @IsOptional()
  @IsUUID()
  assignedToUserId?: string;

  @IsOptional()
  @IsEnum(HousekeepingTaskPriority)
  priority?: HousekeepingTaskPriority;

  @IsOptional()
  @IsDateString()
  dueAt?: string;
}
