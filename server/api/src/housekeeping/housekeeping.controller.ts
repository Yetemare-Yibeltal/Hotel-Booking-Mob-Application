import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { AuthUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

import { HousekeepingService } from './housekeeping.service';
import { CreateHousekeepingTaskDto } from './dto/create-housekeeping-task.dto';
import { ListHousekeepingTasksDto } from './dto/list-housekeeping-tasks.dto';
import { ReassignHousekeepingTaskDto } from './dto/reassign-housekeeping-task.dto';

@ApiTags('Hotel Housekeeping')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('hotels/:hotelId/staff/housekeeping/tasks')
export class HousekeepingController {
  constructor(private readonly housekeepingService: HousekeepingService) {}

  @Get()
  @ApiOperation({
    summary: 'List housekeeping tasks for a hotel',
    description:
      'Hotel managers can view all tasks. Housekeeping employees can view only tasks assigned to them.',
  })
  @ApiParam({
    name: 'hotelId',
    description: 'Hotel UUID',
  })
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Query() filters: ListHousekeepingTasksDto,
  ) {
    return this.housekeepingService.findAll(user.id, hotelId, filters);
  }

  @Post()
  @ApiOperation({
    summary: 'Create a housekeeping task',
    description:
      'Hotel owners and managers can create a task for a hotel room and optionally assign a housekeeping employee.',
  })
  @ApiParam({
    name: 'hotelId',
    description: 'Hotel UUID',
  })
  create(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Body() input: CreateHousekeepingTaskDto,
  ) {
    return this.housekeepingService.create(user.id, hotelId, input);
  }

  @Get(':taskId')
  @ApiOperation({
    summary: 'Get housekeeping task details',
    description:
      'Returns a task belonging to the selected hotel. Housekeeping employees can access only their assigned tasks.',
  })
  @ApiParam({
    name: 'hotelId',
    description: 'Hotel UUID',
  })
  @ApiParam({
    name: 'taskId',
    description: 'Housekeeping task UUID',
  })
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.housekeepingService.findOne(user.id, hotelId, taskId);
  }

  @Patch(':taskId/assignment')
  @ApiOperation({
    summary: 'Assign or unassign a housekeeping employee',
    description:
      'Hotel owners and managers can assign a task to an active housekeeping employee. Send assignedToUserId as null to remove the assignment.',
  })
  @ApiParam({
    name: 'hotelId',
    description: 'Hotel UUID',
  })
  @ApiParam({
    name: 'taskId',
    description: 'Housekeeping task UUID',
  })
  reassign(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
    @Body() input: ReassignHousekeepingTaskDto,
  ) {
    if (input.assignedToUserId === undefined) {
      throw new BadRequestException(
        'assignedToUserId is required. Send a UUID to assign an employee or null to remove the assignment.',
      );
    }

    return this.housekeepingService.reassign(user.id, hotelId, taskId, input.assignedToUserId);
  }

  @Post(':taskId/start')
  @ApiOperation({
    summary: 'Start a housekeeping task',
    description:
      'The assigned housekeeping employee or a hotel manager can start a pending task. The room is marked as CLEANING.',
  })
  @ApiParam({
    name: 'hotelId',
    description: 'Hotel UUID',
  })
  @ApiParam({
    name: 'taskId',
    description: 'Housekeeping task UUID',
  })
  start(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.housekeepingService.start(user.id, hotelId, taskId);
  }

  @Post(':taskId/complete')
  @ApiOperation({
    summary: 'Complete a housekeeping task',
    description:
      'The assigned housekeeping employee or a hotel manager can complete an in-progress task.',
  })
  @ApiParam({
    name: 'hotelId',
    description: 'Hotel UUID',
  })
  @ApiParam({
    name: 'taskId',
    description: 'Housekeeping task UUID',
  })
  complete(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.housekeepingService.complete(user.id, hotelId, taskId);
  }

  @Post(':taskId/cancel')
  @ApiOperation({
    summary: 'Cancel a housekeeping task',
    description: 'Hotel owners and managers can cancel a task that has not yet started.',
  })
  @ApiParam({
    name: 'hotelId',
    description: 'Hotel UUID',
  })
  @ApiParam({
    name: 'taskId',
    description: 'Housekeeping task UUID',
  })
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('hotelId', ParseUUIDPipe) hotelId: string,
    @Param('taskId', ParseUUIDPipe) taskId: string,
  ) {
    return this.housekeepingService.cancel(user.id, hotelId, taskId);
  }
}
