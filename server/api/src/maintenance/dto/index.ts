import { Transform } from 'class-transformer';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateIf,
} from 'class-validator';
import { MaintenanceTaskPriority, MaintenanceTaskStatus } from '../../generated/prisma';

export class CreateMaintenanceTaskDto {
  @IsUUID()
  roomId!: string;

  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  @MaxLength(150)
  title!: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @IsEnum(MaintenanceTaskPriority)
  priority?: MaintenanceTaskPriority;

  @IsOptional()
  @IsUUID()
  assignedToUserId?: string;

  @IsOptional()
  @IsDateString()
  scheduledFor?: string;
}

export class UpdateMaintenanceAssignmentDto {
  @IsOptional()
  @IsUUID()
  assignedToUserId?: string | null;
}

export class UpdateMaintenanceStatusDto {
  @IsEnum(MaintenanceTaskStatus)
  status!: MaintenanceTaskStatus;

  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @ValidateIf((input) => input.status === MaintenanceTaskStatus.COMPLETED)
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  resolutionNotes?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000000)
  costMinor?: number;
}
