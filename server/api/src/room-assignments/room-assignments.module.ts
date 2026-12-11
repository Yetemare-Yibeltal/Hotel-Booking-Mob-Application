import { Module } from '@nestjs/common';
import { RoomAssignmentsController } from './room-assignments.controller';
import { RoomAssignmentsService } from './room-assignments.service';

@Module({
  controllers: [RoomAssignmentsController],
  providers: [RoomAssignmentsService],
  exports: [RoomAssignmentsService],
})
export class RoomAssignmentsModule {}
