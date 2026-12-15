import { IsOptional, IsUUID } from 'class-validator';

export class ReassignHousekeepingTaskDto {
  @IsOptional()
  @IsUUID()
  assignedToUserId?: string | null;
}
