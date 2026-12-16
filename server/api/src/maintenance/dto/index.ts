import {
  IsDateString,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MaintenanceTaskPriority, MaintenanceTaskStatus } from '../../generated/prisma';

export class CreateMaintenanceTaskDto {
  @IsUUID()
  roomId!: string;

  @IsString()
  @MaxLength(150)
  title!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string;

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

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  resolutionNotes?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(1000000000)
  costMinor?: number;
}
