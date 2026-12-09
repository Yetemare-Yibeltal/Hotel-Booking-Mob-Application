import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { RoomStatus } from '../../generated/prisma';

export class UpdateRoomStatusDto {
  @ApiProperty({
    description: 'Operational status of the physical room.',
    enum: RoomStatus,
    example: RoomStatus.CLEANING,
  })
  @IsEnum(RoomStatus)
  status!: RoomStatus;
}
