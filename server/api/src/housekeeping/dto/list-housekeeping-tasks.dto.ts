import { IsEnum, IsOptional, IsUUID } from 'class-validator';
import { HousekeepingTaskStatus } from '../../generated/prisma';

export class ListHousekeepingTasksDto {
  @IsOptional()
  @IsEnum(HousekeepingTaskStatus)
  status?: HousekeepingTaskStatus;

  @IsOptional()
  @IsUUID()
  roomId?: string;

  @IsOptional()
  @IsUUID()
  assignedToUserId?: string;
}
