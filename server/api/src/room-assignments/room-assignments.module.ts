import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AuthModule } from '../auth/auth.module';
import { RoomAssignmentsController } from './room-assignments.controller';
import { RoomAssignmentsService } from './room-assignments.service';

@Module({
  imports: [AuthModule],
  imports: [AuthModule],
  controllers: [RoomAssignmentsController],
  providers: [RoomAssignmentsService],
  exports: [RoomAssignmentsService],
})
export class RoomAssignmentsModule {}
